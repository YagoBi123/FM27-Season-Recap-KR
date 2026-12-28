/* comp-day-v1 (jacob 12-25 23:43 KST "Epl+챔스는 그 경기전에 바뀌게하는건어때" · "다 한세트로 하면 야고비도바뀌고 오버레이도바뀌고", 12-26 00:06 picked "첫 경기 날만 무료"
   and "첫날만 무료라고 넣자"): on a match day of a competition the app theme and every overlay wear that competition's look, and go back the next day.
   comp-next-v1 (jacob 12-26 14:18 KST "다음경기가 챔스면 그떄부터 자동으루바뀌게하자"): for a man who has the set, the look of the NEXT match goes on the day after the last one,
   and stays until that match day is over. The free first day of the others is still the match day alone, so no free day is spent early.
   How: the user's own choice is never touched. What the overlays read (KEYS) is swapped while the day lasts and the own values wait in yagobi.comp.base;
   the theme goes through YG.compTheme (app.js UISK.auto). mod-fanchat.js writes the shop's choice into the base while a day look is on (ovKeep).
   Rules: only when the date reaches the match day, never while a match is being played, never for a competition whose name is not certain.
   occasion-v1 (jacob 12-26 15:05 KST "전부 이대로 만들기"): three more reasons for a look, all overlays only (the app theme stays the user's): one match of any set for free
   (once per set, trialStart), 라이벌전 on the day of a match against a rival, 겨울 경기 on a match day in December and January. A single competition can be bought too.
   occasion-sets-v2 (jacob 12-26 18:13 KST "둘 다 하기"): 결승 무대 on the day of a cup final and 개막전 on the day of the first league match of a season.
   Which one wins: the free match, the cup final, the season's first league match, the rival, a competition the user owns, winter, the free first day of a competition.
   Main window only. Reads the match data, writes only its own keys and KEYS. Tests: dev/checks/cases/comp_day_test.js. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}; Y.mods = Y.mods || {}; if (Y.mods.compday) return;
  var KEYS = ['yagobi.ovset', 'yagobi.ovparts', 'yagobi.moments'], SLOT = /^(lv[23]-)?(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)-/, CHAT = /^(lv[23]-)?ovchat-/;
  // id: [name, group, overlay set, theme, data-comp]. A look is worn only when its set is in READY (its files are in this build).
  var COMP = {
    epl: ['프리미어리그', 'lg', 'isle', 'claude-epl', ''], liga: ['라리가', 'lg', 'liga', 'claude-liga', ''], bund: ['분데스리가', 'lg', 'bund', 'claude-bund', ''], seri: ['세리에A', 'lg', 'seri', 'claude-seri', ''],
    ucl: ['챔피언스리그', 'eu', 'nova', 'claude-nova', ''], uel: ['유로파리그', 'eu', 'roar', 'claude-roar', ''], ecl: ['컨퍼런스리그', 'eu', 'road', 'claude-road', ''],
    fa: ['FA컵', 'cup', 'facup', 'claude-epl', 'fa'], lc: ['카라바오컵', 'cup', 'lcup', 'claude-epl', 'lc'], cdr: ['코파 델 레이', 'cup', 'copa', 'claude-liga', 'cdr'], dfb: ['DFB 포칼', 'cup', 'pokal', 'claude-bund', 'dfb'], cit: ['코파 이탈리아', 'cup', 'coppa', 'claude-seri', 'cit'],
    shield: ['커뮤니티 실드', 'sup', 'shield', 'claude-epl', 'shield'], sce: ['스페인 슈퍼컵', 'sup', 'sce', 'claude-liga', 'sce'], dsc: ['독일 슈퍼컵', 'sup', 'dsc', 'claude-bund', 'dsc'], sci: ['이탈리아 슈퍼컵', 'sup', 'sci', 'claude-seri', 'sci']
  };
  var READY = { isle: 1, nova: 1, seri: 1, liga: 1, bund: 1, roar: 1, road: 1, facup: 1, lcup: 1, copa: 1, pokal: 1, coppa: 1, shield: 1, sce: 1, dsc: 1, sci: 1 };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
  function obj(k) { try { var o = JSON.parse(get(k) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function day(x) { x = String(x || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : ''; }

  // ---- which competition ----
  var OTHER = /여자|여성|women|femen|femm|frauen|유스|youth|u-?\d\d|리저브|reserve|afc|아시아|asia|caf\b|아프리카|africa|concacaf|북중미|libertadores|sudamericana/i;
  function squash(x) { return String(x || '').toLowerCase().replace(/[\s.·'’"-]+/g, ''); }
  // FM gives the club's country in some reads only. Otherwise our own competitions tell it; '' = not certain.
  function country(d) {
    var n = squash(d.nation);
    if (n) return /^(잉글랜드|england|웨일스|wales)$/.test(n) ? 'eng' : /^(스페인|spain)$/.test(n) ? 'esp' : /^(독일|germany)$/.test(n) ? 'ger' : /^(이탈리아|italy)$/.test(n) ? 'ita' : 'x';
    var all = [d.division].concat((d.next || []).map(function (g) { return g && g.comp; }), (d.recent || []).map(function (g) { return g && g.comp; }), (d.cupRuns || []).map(function (r) { return r && r.name; })).map(squash);
    var has = function (re) { return all.some(function (c) { return re.test(c); }); };
    if (has(/^efl|carabao|카라바오|(community|charity)shield|(커뮤니티|채리티)[실쉴]드/)) return 'eng';
    if (has(/copadelrey|코파델레이|라리가|laliga|세군다/)) return 'esp';
    if (has(/dfb|포칼/)) return 'ger';
    if (has(/coppaitalia|코파이탈리아|세리에b|serieb$/) && !has(/브라질|brasil|brazil/)) return 'ita';
    return '';
  }
  function idOf(comp, d) {
    var c = squash(comp), raw = String(comp || ''); if (!c || OTHER.test(raw)) return '';
    if (/컨퍼런스리그|conferenceleague/.test(c)) return 'ecl';
    if (/유로파리그|europaleague/.test(c)) return 'uel';
    if (/챔피언스리그|championsleague/.test(c)) return 'ucl';
    if (/^uefa/.test(c)) return '';
    var at = country(d || {}), is = function (k) { return at === k || at === ''; };
    if (/(커뮤니티|채리티)[실쉴]드|(community|charity)shield/.test(c)) return 'shield';
    if (/코파델레이|copadelrey/.test(c)) return 'cdr';
    if (/dfb포칼|dfbpokal/.test(c)) return 'dfb';
    if (/^(코파이탈리아|coppaitalia)/.test(c) && !/seriec|세리에c|seried|세리에d/.test(c)) return 'cit';
    if (/카라바오|carabao/.test(c) || /^efl(컵|cup)$/.test(c)) return 'lc';
    if (/supercopadeespa|수페르코파데에스파|스페인슈퍼컵/.test(c)) return 'sce';
    if (/beckenbauer|베켄바워|dflsupercup|dfl슈퍼컵|독일슈퍼컵/.test(c)) return 'dsc';
    if (/supercoppaitaliana|수페르코파이탈리아|이탈리아슈퍼컵/.test(c)) return 'sci';
    if (/^(슈퍼컵|supercup)$/.test(c)) return at === 'esp' ? 'sce' : at === 'ger' ? 'dsc' : at === 'ita' ? 'sci' : '';
    if (/^(emirates|에미레이트)?fa(컵|cup)$/.test(c)) return is('eng') ? 'fa' : '';
    if (/^(잉글리시|잉글랜드|english)?(프리미어리그|premierleague|프리미어디비전|premierdivision)$/.test(c)) return is('eng') ? 'epl' : '';
    if (/^(라리가|laliga)/.test(c) && !/2|hypermotion|하이퍼모션/.test(c)) return is('esp') ? 'liga' : '';
    if (/^(독일)?(분데스리가|bundesliga)1?$/.test(c)) return is('ger') ? 'bund' : '';
    if (/^(이탈리아|italian)?(세리에a|seriea)(tim|enilive)?$/.test(c)) return is('ita') ? 'seri' : '';
    return '';
  }
  // rank-cast-v1: whose colours a league's own card wears; '' = none of ours
  function look(comp, d) { var id = idOf(comp, d); return COMP[id] && COMP[id][1] === 'lg' ? id : ''; }
  // Whose look it is: today's match (also when it is over, so its result and paper keep their look), else the next one. {comp, date, today}
  // null = no next match is known, or a friendly comes first.
  function target(d) {
    var D = day(d.gameDate), c = today(d), F = day(d.nextFriendly && d.nextFriendly.date); if (!D) return null; if (c) return { comp: c, date: D, today: 1 };
    var g = (d.next || []).filter(function (x) { return x && day(x.date) >= D; }).sort(function (a, b) { return day(a.date) < day(b.date) ? -1 : day(a.date) > day(b.date) ? 1 : 0; })[0];
    if (!g || !g.comp || g.friendly || F && F >= D && F <= day(g.date) || (d.recent || []).some(function (x) { return x && x.friendly && day(x.date) === D; })) return null;
    return { comp: g.comp, date: day(g.date), today: 0 };
  }
  // Today's match: the live one, one still to come today, or one already played today (the look stays until the date moves on).
  function today(d) {
    var D = day(d.gameDate), m = d.liveMatch && d.liveMatch.match, at = function (g) { return g && !g.friendly && day(g.date) === D && g.comp; };
    if (!D) return '';
    if (m && m.comp && day(m.date) === D && (m.mineHome != null || m.live)) { var x = (d.next || []).concat(d.recent || []).filter(at)[0]; return x ? x.comp : m.comp; }
    var g = (d.next || []).filter(at)[0] || (d.recent || []).filter(at)[0]; return g ? g.comp : '';
  }

  // ---- what may be worn ----
  // cfg: {on: undefined | 1 | 0, off: {id: 1}, nofree: 1 = no free first days (issue 373, '다시 안 바꾸기' on the notice)}. Never decided = off for the set's own use, but the one free day of each competition still shows.
  function cfg() { var c = obj('yagobi.comp.cfg'); c.off = c.off && typeof c.off === 'object' ? c.off : {}; return c; }
  // mod-fanchat.js mirrors the coin book here: {sh: one book for every career, k: {'*' or career: 1}}
  // o = the single ones in the same book: competitions by id, and the sets duel, frost, medal and debut
  function owned(d, id) { var o = obj('yagobi.comp.own'), k = o.sh ? '*' : String(d && d.career || ''); return !!(o.k && o.k[k]) || !!id && has(o, k, id); }
  function has(o, k, id) { return !!(o.o && (' ' + (o.o[k] || '') + ' ').indexOf(' ' + id + ' ') >= 0); }
  function single(d, id) { var o = obj('yagobi.comp.own'); return has(o, o.sh ? '*' : String(d && d.career || ''), id); }
  function place(d, t) { t = t || target(d); return String(d.career || '') + '|' + (t ? t.date : day(d.gameDate)); }
  // '' = the user's own look; else {id, trial}. at = career|day of the match, early = the match is on a later day
  function pick(o) {
    var c = o.cfg, id = o.id; if (!id || !COMP[id] || !o.ready[COMP[id][2]] || c.on === 0 || c.off[id] || o.skip === o.at) return null;
    if (o.owned) return c.on === 1 ? { id: id, trial: 0 } : null;
    if (o.early || c.nofree) return null; var was = o.tried[id]; return !was || was === o.at ? { id: id, trial: 1 } : null;
  }

  // ---- the occasions ---- (ids @medal, @debut, @duel, @frost, @try: no competition, no theme)
  var OCC = { duel: '라이벌전', frost: '겨울 경기', medal: '결승 무대', debut: '개막전' };
  function rival(d, opp) {
    if (!opp) return false; try { if (Y.rivalOf) { var r = Y.rivalOf(d, opp); return !!r && r.tier !== 'area'; } } catch (e) { }
    return (d.rivalsFierce || []).concat(d.rivals || []).indexOf(opp) >= 0;
  }
  function foe(d) { var D = day(d.gameDate), at = function (g) { return g && !g.friendly && day(g.date) === D && g.opp; }, g = (d.next || []).filter(at)[0] || (d.recent || []).filter(at)[0]; return g ? g.opp : ''; }
  // Today's match with its round, from whichever read has it
  function games(d) { var D = day(d.gameDate), m = d.liveMatch && d.liveMatch.match; return (d.next || []).concat(d.recent || [], m && (m.mineHome != null || m.live) ? m : []).filter(function (g) { return g && !g.friendly && day(g.date) === D; }); }
  function league(d, g) { var c = squash(g.comp); return g.league === true || !!c && c === squash(d.division); }
  function final(d) {
    return games(d).some(function (g) { var t = String(g.stage || ''); return !league(d, g) && /결승|\bfinal\b/i.test(t) && !/준결승|준준결승|8강|4강|1\s*\/|semi|quarter|final (stage|phase|round)|결승\s*(토너먼트|라운드|진출)/i.test(t); });
  }
  // The season's first league match: today's is a league one, and our league count stood at 0 before it. No count in the read = not certain = no.
  function opener(d) {
    var L = games(d).filter(function (g) { return league(d, g); }); if (!L.length) return false;
    var row = (d.table || []).filter(function (r) { return r && r.mine; })[0], R = (d.chart || {}).rounds, n = d.status && d.status.played != null ? +d.status.played : row && row.played != null ? +row.played : Array.isArray(R) ? R.filter(function (r) { return r && r.res; }).length : NaN;
    return n === 0 || n === 1 && (L.some(function (g) { return (d.recent || []).indexOf(g) >= 0; }) || !!(d.liveMatch && L.indexOf(d.liveMatch.match) >= 0));   // 1 = today's own result
  }
  function occasion(d, id) {
    var c = cfg(); if (!single(d, id) || (c.occ || {})[id] === 0 || !today(d)) return false;
    if (id === 'medal') return final(d); if (id === 'debut') return opener(d);
    return id === 'duel' ? rival(d, foe(d)) : /^\d{4}-(12|01)-/.test(day(d.gameDate));
  }
  // The free match: {set, name, career, at}. at = the day of the next match not played yet; the look ends when the date passes it.
  function ahead(d) {
    var D = day(d.gameDate), done = (d.recent || []).some(function (g) { return g && day(g.date) === D; });
    return (d.next || []).concat(d.nextFriendly || []).map(function (g) { return g && day(g.date); }).filter(function (x) { return x && (done ? x > D : x >= D); }).sort()[0] || '';
  }
  function trial(d) {
    var t = obj('yagobi.comp.try'), D = day(d.gameDate); if (!t.set) return null;
    if (t.career !== String(d.career || '') || t.at && D > t.at) { put('yagobi.comp.try', null); return null; }
    if (!t.at || D < t.at) { var a = ahead(d); if (a && a !== t.at) { t.at = a; put('yagobi.comp.try', JSON.stringify(t)); } }
    return t;
  }
  function trialUsed(set) { return !!obj('yagobi.comp.trydone')[set]; }
  function trialStart(set, name) {
    var d = Y.state && Y.state.data; if (!d || !day(d.gameDate) || d.archive || !/^[a-z]{2,10}$/.test(set) || trialUsed(set)) return false;
    var done = obj('yagobi.comp.trydone'); done[set] = day(d.gameDate); put('yagobi.comp.trydone', JSON.stringify(done));
    put('yagobi.comp.try', JSON.stringify({ set: set, name: name, career: String(d.career || ''), at: ahead(d) })); tick(d); return true;
  }

  // ---- changing ----
  function theme(id) { var c = id && COMP[id]; try { if (Y.compTheme) Y.compTheme(c ? c[3] : '', c ? c[4] : ''); } catch (e) { } }
  function told() { try { if (Y.mods.infmset && Y.mods.infmset.wornChanged) Y.mods.infmset.wornChanged(); } catch (e) { } }
  function setFor(id) { return COMP[id] ? COMP[id][2] : id === '@try' ? obj('yagobi.comp.try').set || '' : String(id).slice(1); }
  function dress(id, at, trial) {
    var set = setFor(id), now = obj('yagobi.comp.now'), base = now.id ? obj('yagobi.comp.base') : {};
    if (!now.id) KEYS.forEach(function (k) { base[k] = get(k); });
    put('yagobi.comp.base', JSON.stringify(base));   // the own values are safe before anything changes
    put('yagobi.comp.now', JSON.stringify({ id: id, at: at, trial: trial ? 1 : 0 }));
    if (trial) { var t = obj('yagobi.comp.tried'); t[id] = at; put('yagobi.comp.tried', JSON.stringify(t)); }
    put('yagobi.ovset', set);
    put('yagobi.ovparts', String(base['yagobi.ovparts'] || '').split(/\s+/).filter(function (w) { return w && !SLOT.test(w) && !(CHAT.test(w) && dressesChat(set)); }).join(' '));
    var one = String(base['yagobi.moments'] || '').split(/\s+/).filter(function (w) { return /^one-/.test(w); });   // the single moments the user bought stay
    var mom = MOM[set] || (/(?:^|\s)(mom-\S+)/.exec(base['yagobi.moments'] || '') || [])[1];
    if (SCENES.test(set)) put('yagobi.moments', ['win-' + set + 'w', 'cup-' + set + 'c', 'save-' + set + 's'].concat(mom || [], one).join(' ')); else put('yagobi.moments', base['yagobi.moments'] == null ? null : base['yagobi.moments']);
    theme(id); told();
  }
  // set-takes-all-v1: the same places as when a set is put on by hand (mod-fanchat.js ysCovers)
  function dressesChat(set) { return !SCENES.test(set) && !/^(bcast|sprint|folio|orbit)$/.test(set); }
  var MOM = {}; Object.keys(COMP).forEach(function (k) { var s = COMP[k][2]; MOM[s] = 'mom-' + s + 'm'; }); ['duel', 'frost', 'medal', 'debut'].forEach(function (s) { MOM[s] = 'mom-' + s + 'm'; });
  var SCENES = /^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/;   // the sets with their own win, title and save scenes
  function undress() {
    if (!obj('yagobi.comp.now').id) return false;
    var base = obj('yagobi.comp.base'); KEYS.forEach(function (k) { put(k, base[k] == null ? null : base[k]); });
    put('yagobi.comp.now', null); put('yagobi.comp.base', null); theme(''); told(); return true;
  }
  // 원래대로: back at once, and not again for this match
  function undo(d) { d = d || Y.state && Y.state.data || {}; if (obj('yagobi.comp.now').id === '@try') put('yagobi.comp.try', null); else put('yagobi.comp.skip', place(d)); undress(); bar(null); }

  function tick(d) {
    if (!d || !d.club || !day(d.gameDate)) return '';
    var now = obj('yagobi.comp.now'), t = target(d), at = place(d, t), m = d.liveMatch && d.liveMatch.match, live = !!(m && m.live && !m.done);
    if (now.id && !SHOWN) { SHOWN = now.id; theme(now.id); }   // the app was opened again on the same day
    if (live) { if (now.id === '@try') trial(d); return now.id || ''; }                             // never during a match, neither on nor off
    // a read without the fixture list is no news: the look of a match still to come stays
    if (!t && now.id && !(d.next || []).length && !d.nextFriendly && now.at >= at && now.at.split('|')[0] === String(d.career || '') && now.id !== '@try' && (now.id.charAt(0) === '@' || cfg().on === 1)) return now.id;
    var c = cfg(), W = trial(d), free = get('yagobi.comp.skip') !== at, cid = t ? idOf(t.comp, d) : '', P = W ? { id: '@try' } : null;
    if (!P && free) ['medal', 'debut', 'duel'].some(function (k) { if (occasion(d, k)) P = { id: '@' + k }; return P; });
    if (W) at = String(d.career || '') + '|' + (W.at || at);
    if (!P) P = pick({ id: cid, early: t && !t.today, at: at, cfg: c, owned: owned(d, cid), ready: READY, skip: get('yagobi.comp.skip'), tried: obj('yagobi.comp.tried') });
    if ((!P || P.trial) && free && occasion(d, 'frost')) P = { id: '@frost' };
    if (!P) { if (now.id) { undress(); bar(null); } SHOWN = ''; return ''; }
    if (now.id === P.id && now.at === at && (P.id !== '@try' || get('yagobi.ovset') === W.set)) return P.id;
    if (now.id === P.id && !P.trial && (P.id !== '@try' || get('yagobi.ovset') === W.set)) { put('yagobi.comp.now', JSON.stringify({ id: P.id, at: at, trial: 0 })); return P.id; }   // the next match is in the same competition: nothing to change or to tell
    P.early = t && !t.today; dress(P.id, at, P.trial); SHOWN = P.id; bar(P); return P.id;
  }
  var SHOWN = '';

  // ---- the notice ----
  var CSS = '.cday{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);width:max-content;z-index:60;display:flex;align-items:center;gap:12px;max-width:min(640px,calc(100vw - 40px));padding:12px 14px;border-radius:12px;background:#fff;color:#15110e;box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14px;line-height:1.4}'
    + '.cday b{font-size:16px;font-weight:800}.cday u{display:inline-block;text-decoration:none;background:#1b7f3b;color:#fff;font-size:13px;font-weight:800;border-radius:6px;padding:2px 8px;margin-left:8px;white-space:nowrap}.cday p{margin:2px 0 0;color:#4a433d}'
    + '.cday div{min-width:0;flex:1}.cday button{flex:none;border:1px solid #a39b94;border-radius:8px;background:#fff;color:#15110e;font:inherit;font-weight:700;padding:8px 12px;cursor:pointer;white-space:nowrap}.cday button.p{background:#15110e;border-color:#15110e;color:#fff}.cday button:focus-visible{outline:3px solid #1b6fd8;outline-offset:2px}'
    + '@media(max-width:620px){.cday{flex-wrap:wrap;width:auto}.cday div{flex:1 0 100%}}';
  function bar(P) {
    var old = document.getElementById('cday'); if (old) old.remove(); clearTimeout(bar.t); if (!P) return;
    if (!document.getElementById('cdayCss')) { var s = document.createElement('style'); s.id = 'cdayCss'; s.textContent = CSS; document.head.appendChild(s); }
    var el = document.createElement('section'); el.id = 'cday'; el.className = 'cday'; el.setAttribute('role', 'status');
    el.innerHTML = '<div><b></b>' + (P.trial ? '<u>첫날만 무료</u>' : '') + '<p></p></div><button type="button" data-cday="back">원래대로</button>' + (P.trial ? '<button type="button" data-cday="never" title="앞으로 첫 경기 날에도 모습을 바꾸지 않아요. 코인샵의 대회 큰 세트에서 다시 켤 수 있어요">다시 안 바꾸기</button><button type="button" class="p" data-cday="shop">코인샵</button>' : '');
    var C0 = COMP[P.id], T0 = P.id === '@try' && obj('yagobi.comp.try');
    if (!C0) {
      el.querySelector('b').textContent = T0 ? T0.name + ' 써 보는 중' : { '@medal': '오늘은 결승', '@debut': '오늘은 개막전', '@duel': '오늘은 라이벌전' }[P.id] || '오늘은 겨울 경기';
      el.querySelector('p').textContent = T0 ? '다음 한 경기가 끝나면 쓰던 모습으로 돌아와요.' : '경기 날까지 이 모습이고 내일 쓰던 모습으로 돌아와요.';
    }
    if (C0) el.querySelector('b').textContent = P.early ? '다음 경기는 ' + COMP[P.id][0] : '오늘은 ' + COMP[P.id][0] + ' 날';
    if (C0) el.querySelector('p').textContent = P.trial ? '내일 쓰던 모습으로 돌아와요.' : '경기 날까지 이 대회 모습이에요.';
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-cday]'); if (!b) return;
      var w = b.getAttribute('data-cday'); if (w === 'back') undo(); else if (w === 'never') { undo(); var c = cfg(); c.nofree = 1; put('yagobi.comp.cfg', JSON.stringify(c)); } else { bar(null); try { Y.loadMod('fanchat', function () { Y.shop.open('comp'); }); } catch (er) { } }
    });
    document.body.appendChild(el); bar.t = setTimeout(function () { el.remove(); }, P.trial ? 60000 : 15000);   // a try nobody asked for: time to say no
  }
  // the overlay set of a match already played, for its result window ('' = as worn now)
  function setOf(g, d) {
    var w = obj('yagobi.comp.now'), id = w.id && g && idOf(g.comp, d), c = cfg(); if (String(w.id).charAt(0) === '@' && g && day(g.date) === String(w.at).split('|')[1]) return setFor(w.id);
    if (!owned(d, id)) id = ''; return id && c.on === 1 && !c.off[id] && READY[COMP[id][2]] ? COMP[id][2] : '';
  }
  Y.mods.compday = { tick: tick, setOf: setOf, look: look, undo: undo, COMP: COMP, READY: READY, cfg: cfg, owned: owned, tried: function () { return obj('yagobi.comp.tried'); }, now: function () { var id = obj('yagobi.comp.now').id || ''; return COMP[id] ? id : ''; }, wearing: function () { return obj('yagobi.comp.now').id || ''; },
    single: single, OCC: OCC, trialStart: trialStart, trialUsed: trialUsed, trialNow: function () { var d = Y.state && Y.state.data, t = d && trial(d); return t ? t.set : ''; }, trialEnd: function () { put('yagobi.comp.try', null); return tick(Y.state && Y.state.data); },
    sale: function () { return Object.keys(COMP).every(function (k) { return READY[COMP[k][2]]; }); },   // sold only when all sixteen looks are in the build
    set: function (c) { put('yagobi.comp.cfg', JSON.stringify(c)); put('yagobi.comp.skip', null); return tick(Y.state && Y.state.data); },
    _t: { idOf: idOf, country: country, today: today, target: target, pick: pick, KEYS: KEYS } };
})();
