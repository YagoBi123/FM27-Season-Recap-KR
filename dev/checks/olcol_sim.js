// col-one-v1: run mod-olcol.js (FM Sports Daily report + column, no AI) over simulated seasons and measure repeats.
// usage: node dev/checks/olcol_sim.js [seasons=3] [--show N]   exit 1 if a limit fails
const path = require('path'); const E = require(path.join(__dirname, '../../ai/SeasonRecapAI/live/mod-olcol.js')), TO = require(path.join(__dirname, '../../ai/SeasonRecapAI/live/mod-oltoon.js')), BD = require(path.join(__dirname, '../../ai/SeasonRecapAI/live/mod-olboard.js'));  // toon-two-v1: 6면 만평 too
const args = process.argv.slice(2), SEASONS = +(args.find(a => /^\d+$/.test(a)) || 3), SHOW = +(args[args.indexOf('--show') + 1] || 0);
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)];
const CLUB = '브래드포드', TEAMS = ['밀월', '번리', '스완지', 'QPR', '코번트리', '렉섬', '리즈', '입스위치', '미들즈브러', '셰필드 유나이티드', '사우샘프턴', '노리치', '헐 시티', '스토크', '왓퍼드', '프레스턴', '카디프', '블랙번', '더비', '포츠머스', '루턴', '옥스퍼드', '플리머스'];
const SQUAD = [['Wright', 'ST', 24], ['Pointon', 'RW', 26], ['Detourbet', 'CAM', 22], ['Aznar', 'GK', 29], ['Neufville', 'RB', 23], ['Sanderson', 'CB', 27], ['Baldwin', 'CB', 30], ['Cartwright', 'CM', 25], ['Devlin', 'CDM', 28], ['Touray', 'LB', 21], ['Swan', 'ST', 19], ['Segawa', 'CM', 20], ['Jackson', 'RW', 18], ['Hasegawa', 'CM', 24], ['Depú', 'ST', 27]];
const outfield = SQUAD.filter(p => p[1] !== 'GK'), attackers = outfield.filter(p => /ST|RW|CAM|LW/.test(p[1]));
const sk = (t, names) => { let x = t; names.forEach(n => { x = x.split(n).join('@'); }); return x.replace(/\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').trim(); };
const sents = t => t.split(/(?<=[.?!”])\s+/).map(s => s.trim()).filter(s => s.length > 6);
let M = {}, fails = [], report = [];
for (let S = 1; S <= SEASONS; S++) {
  const str = Object.fromEntries(TEAMS.map(t => [t, rnd() * 1.2])), ourStr = 0.6 + S * 0.15; const tbl = Object.fromEntries(TEAMS.concat(CLUB).map(t => [t, { p: 0, gf: 0, ga: 0, w: 0, d: 0, l: 0, pl: 0 }]));
  const squad = SQUAD.map(p => ({ name: p[0], pos: p[1], age: p[2] + S - 1, goals: 0, apps: 0 })), recent = [], cal = [];
  let winRun = 0, unb = 0; const cols = [], stories = [], toons = [], boards = [], pres = [];
  const fixtures = []; for (let r = 0; r < 2; r++) TEAMS.forEach(t => fixtures.push({ opp: t, home: r === 0 ? rnd() < 0.5 : !fixtures.find(f => f.opp === t).home }));
  fixtures.forEach((fx, mi) => {
    const lam = 1.1 + ourStr - str[fx.opp] * 0.6 + (fx.home ? 0.25 : 0), olam = 0.9 + str[fx.opp] * 0.7 - ourStr * 0.3;
    const pois = l => { let L = Math.exp(-Math.max(0.2, l)), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; };
    const gf = Math.min(6, pois(lam)), ga = Math.min(5, pois(olam)), res = gf > ga ? 'W' : gf < ga ? 'L' : 'D';
    const goals = []; for (let i = 0; i < gf; i++) { const p = rnd() < 0.7 ? pick(attackers) : pick(outfield); goals.push({ m: ri(2, 93), us: true, n: p[0], og: rnd() < 0.03 }); const sq = squad.find(q => q.name === p[0]); sq.goals++; }
    for (let i = 0; i < ga; i++) goals.push({ m: ri(2, 93), us: false, n: 'X' + i, og: rnd() < 0.03 });
    const sh = ri(6, 20), osh = ri(5, 18), st = { sh, osh, sot: Math.min(sh, gf + ri(1, 6)), osot: Math.min(osh, ga + ri(0, 6)), xg: +(gf * 0.6 + rnd() * 1.6).toFixed(2), oxg: +(ga * 0.6 + rnd() * 1.4).toFixed(2), pos: ri(35, 66), pass: ri(70, 90), cor: ri(1, 11), ocor: ri(1, 10) }; st.opos = 100 - st.pos;
    // table: our match + others random
    const T = tbl[CLUB], O = tbl[fx.opp]; T.pl++; O.pl++; T.gf += gf; T.ga += ga; O.gf += ga; O.ga += gf; if (res === 'W') { T.w++; T.p += 3; O.l++; } else if (res === 'L') { T.l++; O.w++; O.p += 3; } else { T.d++; T.p++; O.d++; O.p++; }
    TEAMS.filter(t => t !== fx.opp).forEach(t => { const X = tbl[t]; X.pl++; const r = rnd() + str[t] * 0.3; if (r > 0.75) { X.w++; X.p += 3; } else if (r > 0.45) { X.d++; X.p++; } else X.l++; X.gf += ri(0, 3); X.ga += ri(0, 3); });
    const order = Object.keys(tbl).sort((a, b) => tbl[b].p - tbl[a].p || (tbl[b].gf - tbl[b].ga) - (tbl[a].gf - tbl[a].ga)), pos = order.indexOf(CLUB) + 1;
    winRun = res === 'W' ? winRun + 1 : 0; unb = res !== 'L' ? unb + 1 : 0;
    const rows = squad.slice(0, 11).map(p => ({ n: p.name, pos: p.pos, r: +(6 + rnd() * 2.4 + (res === 'W' ? 0.3 : res === 'L' ? -0.4 : 0)).toFixed(1), m: 90 })).concat(squad.slice(11, 13).map(p => ({ n: p.name, pos: p.pos, r: +(6.3 + rnd() * 1.4).toFixed(1), m: ri(8, 30) })));
    squad.slice(0, 13).forEach(p => p.apps++); rows.sort((a, b) => b.r - a.r);
    const date = new Date(Date.UTC(2027 + S - 1, 7, 2 + mi * 6)), iso = date.toISOString().slice(0, 10), md = (date.getUTCMonth() + 1) + '.' + date.getUTCDate();
    const nfx = fixtures[mi + 1], gkRow = rows.find(r => r.n === 'Aznar'), kidRow = rows.find(r => { const p = squad.find(q => q.name === r.n); return p.age <= 21 && r.r >= 7.3 && r.m >= 45; }), subRow = rows.find(r => r.m < 45 && r.r >= 6.8);
    const c = { id: iso + '|' + fx.opp + '|' + S, md, club: CLUB, opp: fx.opp, home: fx.home, gf, ga, res, comp: 'EFL 챔피언십', goals, st, rows, star: rows[0], worst: rows[rows.length - 1], gk: gkRow ? { n: 'Aznar', r: gkRow.r } : null,
      table: { pos, pts: T.p, played: T.pl, size: 24, gap: tbl[order[0]].p - T.p, leader: order[0], won: T.w, drawn: T.d, lost: T.l, gf: T.gf, ga: T.ga }, oppPos: order.indexOf(fx.opp) + 1,
      next: nfx ? { opp: nfx.opp, home: nfx.home, md: 'next', pos: order.indexOf(nfx.opp) + 1 } : null, winRun, unb, att: ri(9000, 24000),
      recent: [{ date: iso, opp: fx.opp, gf, ga, res, home: fx.home }].concat(recent.slice(0, 7)), squad: squad.map(p => ({ name: p.name, goals: p.goals, age: p.age, apps: p.apps })), cal: cal.slice(-40),
      scorers: [...new Set(goals.filter(g => g.us && !g.og).map(g => g.n))].map(n => ({ n, season: squad.find(q => q.name === n).goals })),
      kid: kidRow ? { n: kidRow.n, age: squad.find(q => q.name === kidRow.n).age, r: kidRow.r, apps: squad.find(q => q.name === kidRow.n).apps } : null, sub: subRow ? { n: subRow.n, m: subRow.m, r: subRow.r } : null };
    const col = E.column(c, M), sto = E.story(c, M);
    { const on = {}, d = gf - ga, op = c.oppPos, lg = goals.filter(g => g.us).sort((a, b) => a.m - b.m), lt = goals.filter(g => !g.us).sort((a, b) => a.m - b.m), f3 = recent.slice(0, 2).map(g => g.res).concat(res);
      on[res === 'W' ? 'win' : res === 'L' ? 'loss' : 'draw'] = 1; if (d >= 3) on.rout = 1; if (d <= -3) on.thrash = 1; if (!gf && !ga) on.nil = 1; if (res === 'W' && !ga && d <= 2) on.wall = 1; if (res === 'W' && !fx.home) on.away = 1; if (res === 'L' && fx.home) on.homeLoss = 1; if (res === 'D' && gf >= 2) on.wildDraw = 1;
      if (res === 'W' && op <= pos - 6) on.upset = 1; if (res === 'L' && op >= pos + 8) on.slip = 1; if (pos === 1) on.top = 1; if (pos > 1 && pos <= 3 && Math.abs(c.table.gap) <= 4) on.race = 1; if (pos > 21) on.drown = 1; if (winRun >= 3) on.streak = 1;
      if (f3.filter(r => r === 'L').length >= 2) on.slump = 1; if (unb >= 6 && winRun < 3) on.unbeaten = 1; if (res === 'W' && lg.length && lg[lg.length - 1].m >= 85 && d === 1) on.late = 1; if (res !== 'W' && lt.length && lt[lt.length - 1].m >= 85 && d >= -1) on.lateLoss = 1;
      if (rnd() < 0.06) on.red = 1; if (rnd() < 0.08) on.injury = 1; if (mi < 3 || (mi >= 22 && mi < 26)) on.window = 1; if (rnd() < 0.08) on.busy = 1; const dry = gf ? 0 : 1 + recent.findIndex(g => g.gf > 0); if (!gf && dry >= 2) on.drought = 1; on.calm = 1;
      toons.push(TO.pick(c, { on, x: { nInj: 4, nBusy: 3, nDry: dry, pos } }, M));
      // board-one-v1: the fan board too
      const bB = { inj: on.injury ? [{ n: pick(SQUAD)[0], what: '햄스트링', dur: '2~3주' }] : [], arr: on.window ? [{ n: 'Morton', from: '번리', fee: '£12M' }] : [], budget: '£12.4M', mood: Math.max(5, Math.min(95, 50 + winRun * 8 - f3.filter(r => r === 'L').length * 12)), label: '', trends: [] };
      boards.push(BD.build(c, { on, x: { pos } }, bB, M));
      // board-pre-v1: the next match's 경기 전 스레드, opened D-3, then 내일, then 오늘 (posts pile up); the last one is measured
      if (c.next) { const mt = recent.find(g => g.opp === c.next.opp); let pb = null; [3, 1, 0].forEach(dl => { pb = BD.build(c, { on, x: { pos } }, Object.assign({}, bB, { pre: { days: dl, since: 4 - dl, last: mt ? { res: mt.res, gf: mt.gf, ga: mt.ga } : null } }), M); }); pres.push(pb); } }
    cols.push(col); stories.push(sto); recent.unshift({ date: iso, opp: fx.opp, gf, ga, res, home: fx.home }); cal.push({ id: c.id, md, opp: fx.opp, head: CLUB + ' ' + res + ' ' + gf + '-' + ga });
  });
  // repeats
  const names = [CLUB].concat(TEAMS, SQUAD.map(p => p[0]), ['X0', 'X1', 'X2', 'X3', 'X4']);
  const measure = (list, textOf) => { const sk3 = [], seen = new Set(); let rep3 = [], repS = 0, tot = 0, worst3 = 0;
    list.forEach((x, i) => { const ss = sents(textOf(x)).map(s => sk(s, names)); const prev = new Set([].concat(...sk3.slice(-3))); const r = ss.length ? ss.filter(s => prev.has(s)).length / ss.length : 0; rep3.push(r); worst3 = Math.max(worst3, r); ss.forEach(s => { tot++; if (seen.has(s)) repS++; seen.add(s); }); sk3.push(ss); });
    return { avg3: rep3.reduce((a, b) => a + b, 0) / rep3.length, max3: worst3, season: repS / tot, n: tot / list.length }; };
  const colText = c => [c.title].concat(c.paras).join(' '), stoText = s => s.sections.map(x => x.p.join(' ')).join(' ');
  const mc = measure(cols, colText), ms = measure(stories, stoText);
  if (args.includes('--top') && S === SEASONS) [['칼럼', cols, colText], ['1면', stories, stoText]].forEach(([nm, l, tf]) => { const cnt = {}; l.forEach(x => sents(tf(x)).forEach(s => { const k = sk(s, names); cnt[k] = (cnt[k] || 0) + 1; })); console.log('— ' + nm + ' 자주 나온 문장 틀'); Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, v]) => console.log('  ' + v + '× ' + k)); });
  if (args.includes('--sec') && S === SEASONS) { const by = {}; stories.forEach(st => st.sections.forEach(x => { const b = by[x.k] = by[x.k] || { seen: new Set(), rep: 0, tot: 0 }; sents(x.p.join(' ')).forEach(t => { const k = sk(t, names); b.tot++; if (b.seen.has(k)) b.rep++; b.seen.add(k); }); })); console.log('— 1면 구역별 반복: ' + Object.entries(by).map(([k, b]) => k + ' ' + b.rep + '/' + b.tot).join(' · ')); }
  const titles = cols.map(c => sk(c.title, names)), tRep = titles.length - new Set(titles).size;
  const angles = {}; cols.forEach(c => angles[c.angle] = (angles[c.angle] || 0) + 1);
  const sameAngleRow = cols.filter((c, i) => i && cols[i - 1].angle === c.angle).length;
  report.push({ S, mc, ms, tRep, angles, sameAngleRow });
  const tg = toons.map(t => t.s + '|' + sk(t.a + t.b, names)), tRepG = tg.length - new Set(tg).size, tRow = toons.filter((t, i) => i && toons[i - 1].k === t.k).length, tCnt = {}; toons.forEach(t => tCnt[t.s] = (tCnt[t.s] || 0) + 1);
  console.log(`        만평: ${toons.length}편 · 같은 대사 다시 ${tRepG}번 · 같은 그림 연속 ${tRow}번 · 그림 ${Object.keys(tCnt).length}종 (` + Object.entries(tCnt).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ') + ')');
  { // board-one-v1: titles and comments that come back (names/numbers masked) within the last 3 matches and within the season
    const bt = boards.map(b => b.posts.filter(p => !p.pin).map(p => sk(p.t, names))), bc = boards.map(b => { const top = b.posts.find(p => b.top && p.k === b.top.k) || b.posts[1] || b.posts[0]; return b.posts[0].cms.concat(top.cms).filter(x => !x.re).map(x => sk(x.t, names)); });   // what opens by default: the thread + the top 골망글
    const rate = L => { let w3 = 0, s = 0, tot = 0; const seen = new Set(); L.forEach((xs, i) => { const prev = new Set([].concat(...L.slice(Math.max(0, i - 3), i))); const r = xs.length ? xs.filter(x => prev.has(x)).length / xs.length : 0; w3 = Math.max(w3, r); xs.forEach(x => { tot++; if (seen.has(x)) s++; }); xs.forEach(x => seen.add(x)); }); return { w3, s: s / tot, n: tot / L.length }; };
    const rt = rate(bt), rc = rate(bc), inBoard = boards.filter(b => { const a = [].concat(...b.posts.map(p => p.cms.map(x => x.t))); if (new Set(a).size < a.length && args.includes('--dup')) console.log('   dup:', a.filter((x, i) => a.indexOf(x) !== i).join(' | ')); return new Set(a).size < a.length; }).length, hot = boards.reduce((a, b) => a + b.posts.filter(p => p.hot).length, 0) / boards.length;
    console.log(`        게시판: 제목 ${rt.n.toFixed(1)}개/경기 · 직전 3경기 겹침 최대 ${(rt.w3 * 100).toFixed(0)}% · 시즌 안 반복 ${(rt.s * 100).toFixed(0)}% | 댓글 ${rc.n.toFixed(0)}개/경기 · 직전 3경기 최대 ${(rc.w3 * 100).toFixed(0)}% · 시즌 ${(rc.s * 100).toFixed(0)}% | 한 판 안 같은 댓글 ${inBoard}번 · 골망글 ${hot.toFixed(1)}개`);
    if (rt.w3 > 0.15) fails.push(`시즌 ${S} 게시판 제목 직전 3경기 겹침 ${(rt.w3 * 100).toFixed(0)}% > 15%`); if (rc.w3 > 0.2) fails.push(`시즌 ${S} 게시판 댓글 직전 3경기 겹침 ${(rc.w3 * 100).toFixed(0)}% > 20%`); if (inBoard) fails.push(`시즌 ${S} 게시판 한 판 안 같은 댓글 ${inBoard}번`);
    { // board-pre-v1: pre-match titles / the pre pin + its top post, and no line twice in the merged board
      const qt = pres.map(b => b.posts.filter(p => p.pre && !p.pin).map(p => sk(p.t, names))), qc = pres.map(b => { const top = b.posts.find(p => b.top && p.k === b.top.k) || b.posts[0]; return b.posts[0].cms.concat(top.pre ? top.cms : []).filter(x => !x.re).map(x => sk(x.t, names)); });
      const pt = rate(qt), pc = rate(qc), dupQ = pres.filter(b => { const a = [].concat(...b.posts.map(p => p.cms.map(x => x.t))), tt = b.posts.map(p => p.t); if ((new Set(a).size < a.length || new Set(tt).size < tt.length) && args.includes('--dup')) console.log('   dupQ:', a.concat(tt).filter((x, i, A) => A.indexOf(x) !== i).join(' | ')); return new Set(a).size < a.length || new Set(tt).size < tt.length; }).length, qhot = pres.filter(b => b.top && b.top.pre).length;
      console.log(`        경기 전 스레드: 글 ${pt.n.toFixed(1)}개/경기 · 직전 3경기 제목 겹침 최대 ${(pt.w3 * 100).toFixed(0)}% · 시즌 ${(pt.s * 100).toFixed(0)}% | 댓글 직전 3경기 최대 ${(pc.w3 * 100).toFixed(0)}% · 시즌 ${(pc.s * 100).toFixed(0)}% | 같은 줄 ${dupQ}번 · 맨 위 골망글이 경기 전 글 ${qhot}/${pres.length}`);
      if (pt.w3 > 0.2) fails.push(`시즌 ${S} 경기 전 제목 직전 3경기 겹침 ${(pt.w3 * 100).toFixed(0)}% > 20%`); if (pc.w3 > 0.25) fails.push(`시즌 ${S} 경기 전 댓글 직전 3경기 겹침 ${(pc.w3 * 100).toFixed(0)}% > 25%`); if (dupQ) fails.push(`시즌 ${S} 경기 전 게시판 같은 줄 ${dupQ}번`);
      if (args.includes('--pre') && S === SEASONS) pres.slice(0, 2).forEach(b => b.posts.filter(p => p.pre).forEach(p => console.log('   [' + p.cat + '] ' + p.t + ' (' + p.up + '/' + p.dn + ', ' + p.min + '분)' + (p.hot ? ' ⚽' : '') + '\n      ' + p.b.join(' / ') + '\n      ' + p.cms.map(x => x.w + ': ' + x.t).join(' | '))));
    }
    if (args.includes('--board') && S === SEASONS) boards.slice(0, 2).forEach(b => b.posts.forEach(p => console.log('   [' + p.cat + '] ' + p.t + ' (' + p.up + '/' + p.dn + ')' + (p.hot ? ' ⚽' : '') + '\n      ' + p.b.join(' / ') + '\n      ' + p.cms.map(x => x.w + ': ' + x.t).join(' | '))));
  }
  if (S === 1) { // board-one-v1: the board must not reuse the match-day fan chat's lines (same Korean text, or an 8-letter run)
    const src = require('fs').readFileSync(path.join(__dirname, '../../ai/SeasonRecapAI/live/mod-fanchat.js'), 'utf8'), nm = s => s.replace(/\{[^}]*\}/g, '').replace(/[^가-힣]/g, '');
    const fc = []; (src.match(/'[^'\n]*[가-힣][^'\n]*'/g) || []).forEach(s => s.slice(1, -1).split('|').forEach(x => { const n = nm(x); if (n.length >= 5) fc.push(n); }));
    const mine = []; for (const k in BD.C) BD.C[k].forEach(s => mine.push(s)); for (const T0 of [BD.T, BD.Q]) for (const k in T0) T0[k].forEach(s => { const a = s.split('|'); mine.push(a[1]); a[2].split('¶').forEach(x => mine.push(x)); }); BD.QTH.forEach(s => mine.push(s));
    const hit = mine.filter(s => { const n = nm(s); if (n.length < 5) return false; return fc.some(f => f === n || (n.length >= 8 && [...Array(n.length - 7).keys()].some(i => f.includes(n.slice(i, i + 8))))); });
    console.log(`        게시판 ↔ 팬 채팅: 겹치는 문장 ${hit.length}개` + (hit.length ? ' (' + hit.slice(0, 5).join(' / ') + ')' : '')); if (hit.length) fails.push(`게시판 문장 ${hit.length}개가 팬 채팅과 겹침`);
  }
  if (tRepG > 0) fails.push(`시즌 ${S} 만평 같은 대사 ${tRepG}번`); if (tRow > 2) fails.push(`시즌 ${S} 만평 같은 그림 연속 ${tRow}번`);
  if (SHOW && S === SEASONS) toons.slice(0, SHOW).forEach((t, i) => console.log(`  만평 ${i + 1} [${t.s}] ${t.title} · ${t.tag} · “${t.a}” “${t.b}”`));
  console.log(`시즌 ${S}: 칼럼 ${cols.length}편 · 칼럼당 ${mc.n.toFixed(1)}문장 · 직전 3편과 같은 문장 평균 ${(mc.avg3 * 100).toFixed(1)}% (최대 ${(mc.max3 * 100).toFixed(0)}%) · 시즌 안에서 다시 나온 문장 ${(mc.season * 100).toFixed(1)}% · 같은 제목 틀 ${tRep}번 · 같은 주제 연속 ${sameAngleRow}번`);
  console.log(`        1면 기사: 기사당 ${ms.n.toFixed(1)}문장 · 직전 3편과 같은 문장 평균 ${(ms.avg3 * 100).toFixed(1)}% (최대 ${(ms.max3 * 100).toFixed(0)}%) · 시즌 안에서 다시 나온 문장 ${(ms.season * 100).toFixed(1)}%`);
  console.log('        주제: ' + Object.entries(angles).map(([k, v]) => k + ' ' + v).join(' · '));
  if (mc.max3 > 0.15) fails.push(`시즌 ${S} 칼럼 직전 3편 겹침 최대 ${(mc.max3 * 100).toFixed(0)}% > 15%`);
  if (mc.season > 0.15) fails.push(`시즌 ${S} 칼럼 시즌 안 반복 ${(mc.season * 100).toFixed(0)}% > 15%`);
  if (sameAngleRow > 0) fails.push(`시즌 ${S} 같은 주제 연속 ${sameAngleRow}번`);
  if (ms.max3 > 0.15) fails.push(`시즌 ${S} 1면 기사 직전 3편 겹침 최대 ${(ms.max3 * 100).toFixed(0)}% > 15%`);
  if (ms.season > 0.18) fails.push(`시즌 ${S} 1면 기사 시즌 안 반복 ${(ms.season * 100).toFixed(0)}% > 18%`);
  if (SHOW && S === SEASONS) cols.slice(0, SHOW).forEach((c, i) => { console.log('\n── ' + (i + 1) + '. [' + c.angle + '/' + c.shape + '] ' + c.title + '\n   ' + c.dek); c.paras.forEach(p => console.log('   ' + p)); const s = stories[i]; console.log('   ── 1면 기사'); s.sections.forEach(x => console.log('   [' + x.h + '] ' + x.p.join(' '))); });
}
console.log('memory size', JSON.stringify(M).length, 'bytes');
if (fails.length) { console.log('❌ ' + fails.join(' / ')); process.exit(1); } else console.log('✅ 반복 기준 통과');
