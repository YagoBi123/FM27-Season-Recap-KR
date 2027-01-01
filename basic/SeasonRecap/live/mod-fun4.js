/* Yagobi: four small pages made only of records we already keep (fun4-v1, jacob 12-31 "2356").
   foes   기록 › 라이벌 › 우리를 울린 11명   opponents who did best against us, over every club we met (match records)
   versus 이적 장부 › 산 11명 대 판 11명      our signings against the men we sold, position by position
   money  이적 장부 › 돈의 족보              one sale, the signings of the same window, and what is left of them today
   eyes   스카우팅 › 감독의 눈, 비서의 눈     each picks one man for a position; compared half a year later
   Loaded when one of them opens (eyes: also on the day an open pick is due). Reads only; nothing is sent to FM.
   Stores: careerKey 'moneytree' {l:{signing:sale|''}}, careerKey 'eyes' {v:1,list:[…]} (at most 40). */
(function () {
'use strict';
const Y = window.YG; if (!Y || !window.YG_LG || Y.mods.fun4) return;
const H = window.YG_LG(), esc = H.esc, cn = H.cleanName;
const UI = { foe: null, goals: false, sale: null, links: false, slot: '', open: false, duel: null, msg: '' };
const day = t => String(t || '').slice(0, 10), days = (a, b) => Math.round((Date.parse(day(b)) - Date.parse(day(a))) / 864e5);
const md = t => { t = day(t); return t ? +t.slice(0, 4) + '.' + +t.slice(5, 7) + '.' + +t.slice(8, 10) : ''; };
const f2 = v => (Math.round(v * 100) / 100).toFixed(2);
const batchim = s => { const c = String(s).charCodeAt(String(s).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; };

const CSS = `
.f4{--f4-gold:#f7c859;--f4-goldi:#201709;--f4-blue:#7fb1ff;--f4-blueb:#4a86dc;--f4-red:#ff9c8f;--f4-redb:#cf6458;--f4-green:#6fdca4;--f4-greenb:#2f9465;--f4-line:var(--lay-line,var(--line));--f4-bd:color-mix(in srgb,var(--ink) 24%,transparent);
 container-type:inline-size;color:var(--ink);font-size:14px;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere}
html[data-theme="light"] .f4{--f4-gold:#8a5a00;--f4-goldi:#fff;--f4-blue:#1c5cb8;--f4-red:#a93425;--f4-green:#14653d}
.f4 :is(h3,h4,p){margin:0}.f4 h3{font-size:19px;line-height:1.35}:is(.f4,#f4#f4#f4) .f4-sub{font-size:13px;color:var(--muted)}
:is(.f4,#f4#f4#f4) .f4-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin-bottom:14px}
:is(.f4,#f4#f4#f4) .f4-note{font-size:12px;color:var(--muted);margin-top:14px}
:is(.f4,#f4#f4#f4) .f4-empty{padding:22px 0;color:var(--muted);max-width:60ch}
:is(.f4,#f4#f4#f4) .f4-btn{font:inherit;font-size:14px;font-weight:700;padding:8px 14px;min-height:36px;border-radius:8px;border:1px solid var(--f4-bd);background:var(--soft);color:var(--ink);cursor:pointer}
:is(.f4,#f4#f4#f4) .f4-btn:hover{border-color:currentColor}:is(.f4,#f4#f4#f4) .f4-btn.go{background:var(--f4-gold);border-color:var(--f4-gold);color:var(--f4-goldi)}:is(.f4,#f4#f4#f4) .f4-btn[disabled]{opacity:.75;cursor:default}
.f4 :is(button,select,summary):focus-visible{outline:2px solid var(--f4-blue);outline-offset:2px}
:is(.f4,#f4#f4#f4) .f4-say{border-left:4px solid var(--f4-gold);padding:8px 14px;margin-top:16px;font-size:15px;font-weight:650;background:var(--soft)}
.f4-foes{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(280px,1fr);gap:28px;align-items:start;max-width:1180px}
.f4-pitch{position:relative;aspect-ratio:1/1;max-height:640px;width:100%;border-radius:10px;background:#1f5c36;overflow:hidden}
.f4-pitch>svg{position:absolute;inset:0;width:100%;height:100%}
:is(.f4,#f4#f4#f4) .f4-man{position:absolute;transform:translate(-50%,-26px);width:23%;padding:0;border:0;background:none;color:#fff;font:inherit;text-align:center;cursor:pointer;display:grid;justify-items:center;align-items:normal;justify-content:center;gap:0;z-index:auto;box-shadow:none}
:is(.f4,#f4#f4#f4) .f4-man i{font-style:normal;font-weight:800;font-size:15px;min-width:44px;height:44px;padding:0 5px;display:grid;place-items:center;border-radius:22px;background:#8d2830;border:2px solid #0d2616;color:#fff}
:is(.f4,#f4#f4#f4) .f4-man.top i{background:#f7c859;color:#201709}:is(.f4,#f4#f4#f4) .f4-man.ours i{background:#2a5fb0}:is(.f4,#f4#f4#f4) .f4-man.f4-sel i{outline:3px solid #fff}
:is(.f4,#f4#f4#f4) .f4-man b{font-size:14px;line-height:1.25;margin-top:3px;text-shadow:0 1px 3px #000c}:is(.f4,#f4#f4#f4) .f4-man small{font-size:12px;line-height:1.25;color:#e6f3ea;text-shadow:0 1px 3px #000c}
:is(.f4,#f4#f4#f4) .f4-man b,:is(.f4,#f4#f4#f4) .f4-man small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:is(.f4,#f4#f4#f4) .f4-man.none{cursor:default}:is(.f4,#f4#f4#f4) .f4-man.none i{background:#174729;border-style:dashed;border-color:#8fb89d;color:#d6eadd}
.f4-kv{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid var(--f4-line);font-size:14px}.f4-kv span{color:var(--muted)}.f4-kv b{font-size:16px;text-align:right;font-variant-numeric:tabular-nums}
.f4-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.f4-who{font-size:13px;color:var(--f4-gold);font-weight:700}.f4 h4{font-size:23px;line-height:1.3}
:is(.f4,#f4#f4#f4) .f4-gm{display:flex;width:100%;gap:12px;align-items:baseline;text-align:left;font:inherit;padding:8px 4px;border:0;border-bottom:1px solid var(--f4-line);border-radius:0;background:none;color:var(--ink);cursor:pointer}:is(.f4,#f4#f4#f4) .f4-gm:hover{background:var(--soft)}
:is(.f4,#f4#f4#f4) .f4-gm span{flex:1;min-width:0}:is(.f4,#f4#f4#f4) .f4-gm small{color:var(--muted);font-size:12px}:is(.f4,#f4#f4#f4) .f4-gm b{font-variant-numeric:tabular-nums}
.f4-now{margin-top:16px;padding:12px 14px;border-radius:8px;background:var(--soft)}.f4-now div{display:flex;gap:28px;margin-top:6px}.f4-now small{display:block;font-size:12px;color:var(--muted)}.f4-now b{font-size:20px}
.f4 .red{color:var(--f4-red)}.f4 .blue{color:var(--f4-blue)}.f4 .green{color:var(--f4-green)}.f4 .gold{color:var(--f4-gold)}
.f4-vs{max-width:1080px}.f4-score{display:grid;grid-template-columns:1fr auto 1fr;gap:24px;align-items:center;margin-bottom:14px}.f4-score>div:first-child{text-align:right}.f4-score small{display:block;font-size:13px;color:var(--muted)}.f4-score b{font-size:20px}
.f4-big{font-size:42px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}.f4-big em{font-style:normal;font-size:19px;font-weight:700;color:var(--muted);margin:0 9px}
.f4-r{display:grid;grid-template-columns:minmax(90px,.8fr) minmax(50px,1fr) 44px 104px 44px minmax(50px,1fr) minmax(90px,.8fr);gap:10px;align-items:center;padding:4px 0;min-height:38px}
.f4-r+.f4-r{border-top:1px solid var(--f4-line)}:is(.f4,#f4#f4#f4) .f4-r button{all:unset;cursor:pointer;min-width:0;box-sizing:border-box}:is(.f4,#f4#f4#f4) .f4-r button:hover b{text-decoration:underline}:is(.f4,#f4#f4#f4) .f4-r button:focus-visible{outline:2px solid var(--f4-blue)}
.f4-r b{font-size:14px;font-weight:600;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.f4-r .w b{font-weight:850}.f4-r small{display:block;font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:is(.f4,#f4#f4#f4) .f4-r .l{text-align:right}.f4-r>em{font-style:normal;font-size:12px;color:var(--muted);text-align:center}.f4-r>span{font-weight:750;text-align:center;font-variant-numeric:tabular-nums}
.f4-r>i{display:flex;height:15px}.f4-r>i.a{justify-content:flex-end}.f4-r>i u{display:block;height:100%;border-radius:3px;background:var(--f4-blueb);opacity:.45}.f4-r>i.b u{background:var(--f4-redb)}.f4-r>i.w u{opacity:1}
@container (max-width:680px){.f4-foes{grid-template-columns:minmax(0,1fr)}.f4-r{grid-template-columns:minmax(0,1fr) 40px 74px 40px minmax(0,1fr);gap:6px}.f4-r>i{display:none}.f4-score{gap:12px}.f4-score b{font-size:16px}}
.f4-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}:is(.f4,#f4#f4#f4) .f4-chips button{font:inherit;font-size:13px;font-weight:700;padding:6px 11px;min-height:32px;border-radius:8px;border:1px solid var(--f4-bd);background:var(--soft);color:var(--ink);cursor:pointer}:is(.f4,#f4#f4#f4) .f4-chips button.on{border-color:var(--f4-gold);box-shadow:inset 0 0 0 1px var(--f4-gold)}
.f4-tw{overflow-x:auto;padding-bottom:4px}.f4-tree{position:relative}.f4-tree svg{position:absolute;inset:0;width:100%;height:100%}
.f4-nd{position:absolute;box-sizing:border-box;height:62px;padding:8px 12px;border:2px solid var(--f4-line);border-radius:9px;background:var(--panel,var(--soft));display:grid;align-content:center}
.f4-nd>div{display:flex;gap:8px;justify-content:space-between;align-items:baseline}.f4-nd b{font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.f4-nd strong{font-size:15px;white-space:nowrap}.f4-nd small{font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.f4-nd.s{border-color:var(--f4-redb)}.f4-nd.s strong{color:var(--f4-red)}.f4-nd.b{border-color:var(--f4-blueb)}.f4-nd.b strong{color:var(--f4-blue)}.f4-nd.n{border-color:var(--f4-greenb)}.f4-nd.n strong{color:var(--f4-green)}
.f4-leg{max-width:1180px;display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13px;margin-top:12px}:is(.f4,#f4#f4#f4) .f4-leg button{margin-left:auto}
.f4-lk{display:grid;gap:0;max-width:720px;margin-top:12px}.f4-lk label{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--f4-line)}:is(.f4,#f4#f4#f4) .f4-lk select{font:inherit;font-size:14px;padding:6px 8px;max-width:100%;border-radius:7px;border:1px solid var(--f4-bd);background:var(--panel,var(--soft));color:var(--ink)}
.f4-eyes{margin-top:22px;padding-top:18px;border-top:1px solid var(--f4-line)}.f4-duel{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(170px,220px);gap:16px;max-width:1180px;align-items:start}
.f4-side{border:1px solid var(--f4-bd);border-radius:10px;padding:14px 16px;min-width:0}.f4-side.win{border:2px solid var(--f4-gold);padding:13px 15px}.f4-side.ai.win{border-color:var(--f4-blueb)}
.f4-side>header{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700}.f4-side>header u{text-decoration:none;font-size:12px;font-weight:800;padding:1px 9px;border-radius:5px;background:var(--f4-gold);color:var(--f4-goldi)}.f4-side.ai>header u{background:var(--f4-blueb);color:#fff}
.f4-side>b{display:block;font-size:20px;line-height:1.35}.f4-side svg{display:block;width:100%;height:74px;margin:8px 0 2px}.f4-side .f4-kv{padding:7px 0}.f4-side .f4-kv:last-child{border:0}.f4-side .f4-kv b.w::after{content:" ✓"}
.f4-sq{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0}:is(.f4,#f4#f4#f4) .f4-sq button{width:26px;height:26px;min-height:0;padding:0;border-radius:6px;border:2px solid transparent;cursor:pointer;font-size:12px;font-weight:800;color:#fff;background:#6a737d}:is(.f4,#f4#f4#f4) .f4-sq button.me{background:#f7c859;color:#201709}:is(.f4,#f4#f4#f4) .f4-sq button.ai{background:#3b74c6}:is(.f4,#f4#f4#f4) .f4-sq button.on{border-color:var(--ink)}
.f4-op{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center;padding:9px 0;border-bottom:1px solid var(--f4-line)}.f4-op>span:first-child{flex:1;min-width:220px}
.f4-cand{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;max-width:1180px}:is(.f4,#f4#f4#f4) .f4-cand button{font:inherit;text-align:left;padding:10px 12px;border-radius:8px;border:1px solid var(--f4-bd);background:var(--soft);color:var(--ink);cursor:pointer;min-width:0}:is(.f4,#f4#f4#f4) .f4-cand button:hover{border-color:var(--f4-gold)}:is(.f4,#f4#f4#f4) .f4-cand b{display:block;font-size:15px}:is(.f4,#f4#f4#f4) .f4-cand small{display:block;font-size:12px;color:var(--muted)}
@container (max-width:760px){.f4-duel{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.f4-duel>aside{grid-column:1/-1}}@container (max-width:480px){.f4-duel{grid-template-columns:minmax(0,1fr)}}
`;
function css() { if (document.getElementById('f4-css')) return; const s = document.createElement('style'); s.id = 'f4-css'; s.textContent = CSS; document.head.appendChild(s); }
const wrap = (id, h) => { css(); return `<section class="f4" id="f4-${id}">${h}</section>`; };
const head = (t, s) => `<div class="f4-head"><h3>${t}</h3><span class="f4-sub">${s}</span></div>`;

// ═════ 우리를 울린 11명 ═════
const FIELD = [['GK', 50, 88], ['LB', 13, 69], ['CB', 37, 72], ['CB', 63, 72], ['RB', 87, 69], ['CM', 24, 45], ['CM', 50, 49], ['CM', 76, 45], ['LW', 17, 19], ['ST', 50, 13], ['RW', 83, 19]];
const GROUP = { GK: 'GK', SW: 'CB', CB: 'CB', LB: 'LB', LWB: 'LB', RB: 'RB', RWB: 'RB', CDM: 'CM', CM: 'CM', CAM: 'CM', LM: 'LW', LW: 'LW', RM: 'RW', RW: 'RW', ST: 'ST' };
const KO = { GK: '골키퍼', CB: '중앙 수비', LB: '왼쪽 수비', RB: '오른쪽 수비', CM: '중앙 미드필더', LW: '왼쪽 윙', RW: '오른쪽 윙', ST: '공격수' };
function foesOf(d) {
  let recs = []; try { recs = Y.mcStore(d).list || []; } catch (e) { }
  const ids = {}, by = {}, seen = {}; let n = 0;
  const games = [];
  for (const r of recs) {
    if (!r || r.live || Y.isFriendlyComp?.(r.comp)) continue;
    const mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, us = mh ? r.home : r.away, opp = mh ? r.away : r.home, men = (mh ? r.aMen : r.hMen) || [];
    if (!opp || !men.length || cn(us) !== cn(d.club)) continue;
    const g = day(r.date) + '|' + opp; if (seen[g]) continue; seen[g] = 1; n++;   // one match kept twice counts once
    games.push([r, opp, men, mh]);
    for (const m of men) if (m?.name && m.pf != null) ids[cn(m.name) + '|' + cn(opp)] = m.pf;
  }
  for (const [r, opp, men, mh] of games) for (const m of men) {
    if (!m?.name || !(+m.rating > 0 || +m.goals > 0)) continue;   // on the bench only
    const nk = cn(m.name) + '|' + cn(opp), id = ids[nk], k = id != null ? 'i' + id : nk;
    const x = by[k] = by[k] || { k, id, n: cn(m.name), club: opp, last: '', gm: [], g: 0, a: 0, rs: 0, rn: 0, pos: {} };
    x.gm.push({ id: r.id, date: day(r.date), opp, gf: mh ? r.hs : r.as, ga: mh ? r.as : r.hs, g: +m.goals || 0, r: +m.rating || 0 });
    x.g += +m.goals || 0; x.a += +m.assists || 0; if (+m.rating > 0) { x.rs += +m.rating; x.rn++; }
    if (day(r.date) > x.last) { x.last = day(r.date); x.club = opp; }
    let p = ''; try { p = GROUP[Y.mcBitPos(m)] || ''; } catch (e) { }
    if (!p && +m.saves > 0) p = 'GK';
    if (p) x.pos[p] = (x.pos[p] || 0) + 1;
  }
  const pool = Object.values(by).filter(x => x.gm.length >= 2);
  for (const x of pool) { x.r = x.rn ? x.rs / x.rn : 0; x.hurt = x.g + x.a * .5 + (x.r ? (x.r - 6.7) * 1.6 : 0) + Math.min(x.gm.length, 6) * .05; x.p = Object.keys(x.pos).sort((a, b) => x.pos[b] - x.pos[a])[0] || ''; x.gm.sort((a, b) => b.date.localeCompare(a.date)); }
  pool.sort((a, b) => b.hurt - a.hurt);
  const used = new Set(), xi = FIELD.map(() => null);
  const take = f => { const x = pool.find(x => !used.has(x) && f(x)); if (x) used.add(x); return x || null; };
  FIELD.forEach(([p], i) => { xi[i] = take(x => x.p === p); });
  FIELD.forEach(([p], i) => { if (!xi[i]) xi[i] = take(x => x.pos[p]); });   // he played there at least once against us
  return { xi, n, top: pool.find(x => used.has(x)) || null };
}
const sig = {};
function memo(k, s, f) { if (!sig[k] || sig[k].s !== s) sig[k] = { s, v: f() }; return sig[k].v; }
function foeSet(d) { let L = []; try { L = Y.mcStore(d).list || []; } catch (e) { } return memo('foe', [d.career, d.club, d.gameDate, L.length, L[0]?.id, L[0]?.done].join('|'), () => foesOf(d)); }
// The scouting file of an opponent: by id, else the only man of that name at that club.
function fileOf(d, x) {
  const all = Y.scModel(d).all || [];
  if (x.id != null) { const p = all.find(p => !p.mine && String(p.raw?.id) === String(x.id)); if (p) return p; }
  const L = all.filter(p => !p.mine && cn(p.name) === x.n && (!p.club || cn(p.club) === cn(x.club)));
  return L.length === 1 ? L[0] : null;
}
function signedOf(d, x) {
  const sq = d.squad || [];
  if (x.id != null) return sq.find(p => String(p.id) === String(x.id)) || null;
  const p = sq.filter(p => cn(p.name) === x.n); if (p.length !== 1) return null;
  try { return H.byList(d).some(b => cn(b.b.n) === x.n && cn(b.b.from) === cn(x.club)) ? p[0] : null; } catch (e) { return null; }
}
function foes(d) {
  const { xi, n, top } = foeSet(d), t = head('우리를 울린 11명', '우리를 만날 때마다 잘했던 상대 선수로 만든 팀');
  if (!top) return wrap('foes', t + '<p class="f4-empty">두 번 이상 만난 상대 선수가 생기면 여기에 11명이 모여요. 경기 기록은 매치센터에 저장된 것을 써요.</p>');
  const sel = xi.find(x => x && x.k === UI.foe) || top;
  const men = FIELD.map(([p, l, y], i) => {
    const x = xi[i], at = `style="left:${l}%;top:${y}%"`;
    if (!x) return `<div class="f4-man none" ${at}><i>–</i><small>${KO[p]}</small></div>`;
    return `<button type="button" class="f4-man${x === top ? ' top' : ''}${signedOf(d, x) ? ' ours' : ''}${x === sel ? ' f4-sel' : ''}" ${at} data-f4foe="${esc(x.k)}" aria-pressed="${x === sel}" title="${esc(x.n)}, ${esc(x.club)}"><i>${x.g ? x.g + '골' : x.r.toFixed(1)}</i><b>${esc(H.lastName(x.n))}</b><small>${esc(x.club)}</small></button>`;
  }).join('');
  const lines = '<svg viewBox="0 0 100 100" fill="none" stroke="#ffffff70" stroke-width=".35" aria-hidden="true"><path d="M2.5 2.5h95v95h-95zM2.5 50h95M32 2.5v13h36v-13M32 97.5v-13h36v13"/><circle cx="50" cy="50" r="9"/></svg>';
  return wrap('foes', t + `<div class="f4-foes"><div class="f4-pitch">${lines}${men}</div><div>${foeCard(d, sel)}</div></div><p class="f4-note">저장된 ${n}경기에서 두 번 이상 만난 선수만 뽑아요. 동그라미 안은 우리에게 넣은 골이고, 골이 없으면 우리 상대 평점이에요. 친선 경기는 빼요.</p>`);
}
function foeCard(d, x) {
  const pl = fileOf(d, x), our = signedOf(d, x), kv = (a, b) => `<div class="f4-kv"><span>${a}</span><b>${b}</b></div>`;
  const on = pl && (Y.state.scS || Y.scStore(d)).board[pl.key];
  let h = `<p class="f4-who">${KO[x.p] || '자리 모름'}, ${esc(x.club)}</p><h4>${esc(x.n)}</h4>`
    + kv('우리와 붙은 경기', x.gm.length + '경기' + (x.g ? ' ' + x.g + '골' : '') + (x.a ? ' ' + x.a + '도움' : '')) + kv('우리 상대 평점', x.r ? f2(x.r) : '기록 없음');
  if (pl && !our) {
    if (pl.rating) h += kv('시즌 전체 평점', f2(pl.rating));
    if (pl.months != null && pl.months >= 0) h += kv('계약', pl.months < 1 ? '한 달 안에 끝나요' : pl.months + '개월 남음');
    if (pl.value > 0) h += kv('몸값', esc(Y.scMoneyText(pl)));
  }
  h += '<div class="f4-acts">';
  if (!our && pl) h += `<button type="button" class="f4-btn go" data-f4add="${esc(pl.key)}"${on ? ' disabled' : ''}>${on ? '영입 후보에 있어요' : '영입 후보에 담기'}</button><button type="button" class="f4-btn" data-f4file="${esc(pl.key)}">스카우팅에서 보기</button>`;
  h += `<button type="button" class="f4-btn" data-f4games aria-expanded="${UI.goals}">${x.g ? '그 골들 보기' : '그 경기들 보기'}</button></div>`;
  if (!our && !pl) h += '<p class="f4-note">스카우팅에서 아직 못 본 선수라 계약과 몸값은 몰라요. FM에서 스카우트를 보내면 후보에 담을 수 있어요.</p>';
  if (UI.goals) h += '<div style="margin-top:10px">' + x.gm.filter(g => !x.g || g.g).map(g => `<button type="button" class="f4-gm" data-f4match="${esc(g.id || '')}" title="이 경기 열기"><span>${md(g.date)} ${esc(g.opp)}전 <small>${g.gf ?? '–'} : ${g.ga ?? '–'}</small></span><b>${g.g ? g.g + '골' : ''}${g.g && g.r ? ' · ' : ''}${g.r ? '평점 ' + g.r.toFixed(1) : ''}</b></button>`).join('') + '</div>';
  if (our) {
    let g = +our.goals || 0, r = our.rating, a = +our.apps || 0;
    try { const u = H.lgAll(d).find(p => p.id != null ? String(p.id) === String(our.id) : cn(p.n) === cn(our.name)); if (u) { g = u.goals; r = u.rating; a = u.apps; } } catch (e) { }
    h += `<div class="f4-now"><strong>울리던 선수, 이제 우리 선수</strong><div><p><small>우리 상대로</small><b class="red">${x.g ? x.g + '골' : '평점 ' + f2(x.r)}</b></p><p><small>우리 팀에서 ${a}경기</small><b class="green">${x.g ? g + '골' : r ? '평점 ' + f2(r) : '기록 전'}</b></p></div></div>`;
  }
  return h;
}

// ═════ 산 11명 대 판 11명 ═════
const SIDES = ['GK', 'RB', 'CB', 'CB', 'LB', 'RW', 'CM', 'CM', 'LW', 'ST', 'ST'], MINAPPS = 5;
function groupsOf(t) {   // FM's own text ("D/WB (RL), DM") and our short codes ("RWB")
  const out = new Set();
  String(t || '').toUpperCase().split(',').forEach(s => {
    s = s.trim(); const code = GROUP[s] || GROUP[String(H.posName(s) || '').toUpperCase()]; if (code) { out.add(code); return; }
    const m = s.match(/^([A-Z/]+)\s*(?:\(([RLC]+)\))?/); if (!m) return;
    const side = m[2] || 'C';
    m[1].split('/').forEach(p => { for (const c of side) {
      if (/^GK/.test(p)) out.add('GK'); else if (/^(ST|S|CF|F)$/.test(p)) out.add('ST'); else if (p === 'DM') out.add('CM');
      else if (/^(D|WB|SW)$/.test(p)) out.add(c === 'L' ? 'LB' : c === 'R' ? 'RB' : 'CB'); else if (/^(M|AM)$/.test(p)) out.add(c === 'L' ? 'LW' : c === 'R' ? 'RW' : 'CM');
    } });
  });
  return [...out];
}
function eleven(L) {
  const used = new Set(), out = SIDES.map(() => null); L.sort((a, b) => b.r - a.r);
  for (const first of [true, false]) SIDES.forEach((p, i) => { if (out[i]) return; const x = L.find(x => !used.has(x) && (first ? x.p[0] === p : x.p.includes(p))); if (x) { used.add(x); out[i] = x; } });
  return out;
}
function versus(d) {
  const led = Y.mods.ledger, R = led.rows(d, {}), gone = {}; try { H.gnList(d).forEach(x => { gone['out|' + x.k] = x.e.now || {}; }); } catch (e) { }
  let few = 0, all = null;
  const was = r => { if (!all) try { all = H.lgAll(d); } catch (e) { all = []; } return all.find(p => r.id != null && p.id != null ? String(p.id) === String(r.id) : cn(p.n) === r.n)?.pos || ''; };   // where he played for us
  const pick = t => R.filter(r => r.t === t && !r.loan).map(r => {
    const g = gone[r.k] || {}, sq = t === 'in' && (d.squad || []).find(p => r.id != null ? String(p.id) === String(r.id) : cn(p.name) === r.n);
    const p = groupsOf(sq && sq.pos || g.ps || r.us?.pos || r.pos || was(r)); const x = { k: r.k, n: r.n, p: p.length ? p : groupsOf(r.pos), r: +r.now?.r || 0, a: r.now?.a || 0 };
    x.sub = t === 'in' ? x.a + '경기' : (g.c || r.to || '팀 모름') + (g.dv && g.dv !== d.division ? ' · ' + g.dv : '');
    if (!(x.r > 0 && x.a >= MINAPPS && x.p.length)) { few++; return null; } return x;
  }).filter(Boolean);
  const A = eleven(pick('in')), B = eleven(pick('out')), t = head('산 11명 대 판 11명', '내 이적은 이득이었을까, 자리마다 붙여 봐요');
  if (!A.some(Boolean) || !B.some(Boolean)) return wrap('versus', t + `<p class="f4-empty">산 선수와 판 선수가 각각 ${MINAPPS}경기 이상 뛰면 한 자리씩 붙여 드려요. ${A.some(Boolean) ? '아직 평점을 읽은 판 선수가 없어요.' : '아직 평점이 쌓인 산 선수가 없어요.'}</p>`);
  let a = 0, b = 0, worst = null; const both = [];
  const rows = SIDES.map((p, i) => {
    const x = A[i], y = B[i], dx = x && y ? Math.round(x.r * 100) - Math.round(y.r * 100) : null;
    if (dx != null) { both.push([x, y]); if (dx > 0) a++; if (dx < 0) { b++; if (!worst || dx < worst.dx) worst = { dx, x, y, p }; } }
    const w = v => Math.max(6, Math.min(100, (v - 6) / 2 * 100)).toFixed(0);
    const nm = (m, c, on) => m ? `<button type="button" class="${c}${on ? ' w' : ''}" data-f4row="${esc(m.k)}" title="${esc(m.n)} 기록 열기"><b>${esc(H.lastName(m.n))}</b><small>${esc(m.sub)}</small></button>` : `<div class="${c}"><small>빈자리</small></div>`;
    return `<div class="f4-r">${nm(x, 'l', dx > 0)}<i class="a${dx > 0 ? ' w' : ''}">${x ? `<u style="width:${w(x.r)}%"></u>` : ''}</i><span>${x ? f2(x.r) : '–'}</span><em>${KO[p]}</em><span>${y ? f2(y.r) : '–'}</span><i class="b${dx < 0 ? ' w' : ''}">${y ? `<u style="width:${w(y.r)}%"></u>` : ''}</i>${nm(y, '', dx < 0)}</div>`;
  }).join('');
  const avg = i => both.length ? f2(both.reduce((s, q) => s + q[i].r, 0) / both.length) : '–';
  const say = !both.length ? '같은 자리에 둘 다 있는 경우가 아직 없어요.' : worst ? `가장 아쉬운 자리는 ${KO[worst.p]}예요. 판 ${esc(H.lastName(worst.y.n))}의 평점이 산 ${esc(H.lastName(worst.x.n))}보다 ${f2(-worst.dx / 100)} 높아요.`.replace(/(윙|필더|퍼|수비|공격수)예요/, (m, s) => s + (batchim(s) ? '이에요' : '예요')) : '붙여 본 모든 자리에서 산 선수가 뒤지지 않아요.';
  return wrap('versus', t + `<div class="f4-vs"><div class="f4-score"><div><small>내가 산 선수들, 우리 팀에서</small><b>평균 평점 ${avg(0)}</b></div><div class="f4-big"><span class="blue">${a}</span><em>대</em><span class="red">${b}</span></div><div><small>내가 판 선수들, 지금 팀에서</small><b>평균 평점 ${avg(1)}</b></div></div>${rows}<p class="f4-say">${say}</p></div><p class="f4-note">${MINAPPS}경기 이상 뛰고 평점을 읽은 선수 가운데 자리마다 평점이 높은 순서로 넣어요. 점수와 평균은 두 쪽이 다 찬 자리만 세요. 리그가 다르면 팀 옆에 적어요. 임대는 빼요.${few ? ` 기록이 모자라 빠진 선수가 ${few}명 있어요.` : ''}</p>`);
}

// ═════ 돈의 족보 ═════
const treeKey = d => Y.careerKey(d, 'moneytree');
function links(d) { const s = Y.loadJson(treeKey(d), null); return s && s.l ? s : { l: {} }; }
function deals(d) {
  const led = Y.mods.ledger, R = led.rows(d), ok = r => r.amt > 0 && day(r.date) && !r.loan;
  const S = R.filter(r => r.t === 'out' && ok(r)), B = R.filter(r => r.t === 'in' && ok(r)), own = links(d).l, to = {}, left = {};
  S.forEach(s => { left[s.k] = s.amt; s.w = led.win(s.date, s.sea); }); B.forEach(b => { b.w = led.win(b.date, b.sea); });
  const sk = new Set(S.map(s => s.k)), byAmt = [...B].sort((a, b) => b.amt - a.amt);
  byAmt.forEach(b => { if (b.k in own && (own[b.k] === '' || sk.has(own[b.k]))) { to[b.k] = own[b.k]; if (own[b.k]) left[own[b.k]] -= b.amt; } });
  // FM never says which money paid for whom: the sale of the same window with most money left, if it covers at least half of the fee
  byAmt.forEach(b => { if (b.k in to) return; const s = S.filter(s => s.w === b.w && s.n !== b.n && left[s.k] >= b.amt / 2).sort((x, y) => left[y.k] - left[x.k])[0]; to[b.k] = s ? s.k : ''; if (s) left[s.k] -= b.amt; });
  const later = b => S.find(s => (b.id != null && s.id != null ? String(b.id) === String(s.id) : b.n === s.n) && day(s.date) >= day(b.date));
  return { S, B, to, later, kids: s => B.filter(b => to[b.k] === s.k).sort((x, y) => y.amt - x.amt), val: b => led.val(b.now, d) || led.val(sqv(d, b), d) || 0, M: v => H.moneyRaw(d, v) };
}
const sqv = (d, b) => { const p = (d.squad || []).find(p => b.id != null ? String(p.id) === String(b.id) : cn(p.name) === b.n); return p ? { v1: p.valueMin, v2: p.valueMax } : {}; };
const MAXDEEP = 5;
function branch(D, s, path) {
  const kids = path.length >= MAXDEEP ? [] : D.kids(s).filter(b => !path.includes(b.k)), n = { t: 's', r: s, amt: s.amt, c: [], more: path.length >= MAXDEEP && D.kids(s).length > 0 };
  let spent = 0;
  kids.forEach(b => {
    spent += b.amt; const p = path.concat(s.k, b.k), out = D.later(b), x = { t: 'b', r: b, amt: b.amt, c: [] };
    if (out && !path.includes(out.k) && out.k !== s.k) x.c.push(branch(D, out, p)); else { const v = b.here ? D.val(b) : 0; x.end = { v, here: b.here }; }
    n.c.push(x);
  });
  n.rest = Math.max(0, s.amt - spent); return n;
}
function sums(n, o) { if (n.t === 's') { if (!n.c.length) o.cash += n.amt; else o.cash += n.rest; } else if (n.end) { if (n.end.here) { o.now += n.end.v; o.men.push([n.r.n, n.end.v]); } } n.c.forEach(c => sums(c, o)); return o; }
function money(d) {
  const D = deals(d), t = '돈의 족보', sub = '한 명을 판 돈이 지금 누구로 남았을까';
  if (!D.S.length) return wrap('money', head(t, sub) + '<p class="f4-empty">이적료를 받고 선수를 팔면 그 돈이 누구로 이어졌는지 여기에 그려요.</p>');
  const T = D.S.map(s => { const n = branch(D, s, []); return { s, n, o: sums(n, { now: 0, cash: 0, men: [] }) }; }).sort((a, b) => (b.n.c.length > 0) - (a.n.c.length > 0) || b.o.now - a.o.now || b.s.amt - a.s.amt);
  const cur = T.find(x => x.s.k === UI.sale) || T[0], { s, n, o } = cur, big = o.men.sort((a, b) => b[1] - a[1]).filter(m => m[1] > 0);
  const chips = T.length > 1 ? '<div class="f4-chips" role="group" aria-label="판 선수">' + T.slice(0, 10).map(x => `<button type="button" data-f4sale="${esc(x.s.k)}" class="${x === cur ? 'on' : ''}" aria-pressed="${x === cur}">${esc(H.lastName(x.s.n))} ${D.M(x.s.amt)}</button>`).join('') + '</div>' : '';
  const title = !n.c.length ? `${esc(H.lastName(s.n))} 판 돈 ${D.M(s.amt)}, 이어진 영입이 아직 없어요` : `${esc(H.lastName(s.n))} 판 돈 ${D.M(s.amt)}, ${o.now > 0 ? '지금은 ' + D.M(o.now) : o.men.length ? '지금 몸값은 아직 몰라요' : '지금은 남은 선수가 없어요'}`;
  const det = big.length ? big.slice(0, 5).map(m => `${esc(H.lastName(m[0]))} ${D.M(m[1])}`).join(', ') + (big.length > 5 ? ` 외 ${big.length - 5}명` : '') : n.c.length ? (o.men.length ? '몸값은 FM이 알려 주면 채워져요' : '산 선수가 모두 떠났어요') : `${esc(s.w)} 이적시장에서 팔았어요`;
  const cash = o.cash > 0 && n.c.length ? ` · 선수로 이어지지 않은 돈 ${D.M(o.cash)}` : '';
  return wrap('money', head(t, sub) + chips + `<h4>${title}</h4><p class="f4-sub">${det}${cash}</p>` + (n.c.length ? draw(D, n) : '')
    + `<div class="f4-leg"><span><b class="red">빨강</b> 판 돈</span><span><b class="blue">파랑</b> 산 돈</span><span><b class="green">초록</b> 지금 몸값</span>${D.B.length ? `<button type="button" class="f4-btn" data-f4links aria-expanded="${UI.links}">${UI.links ? '연결 접기' : '연결 바꾸기'}</button>` : ''}</div>`
    + (UI.links ? linkForm(D, n) : '') + '<p class="f4-note">FM은 어느 돈으로 누구를 샀는지 알려 주지 않아요. 같은 이적시장에서 판 돈 가운데 가장 많이 남은 쪽에 이어 두고, 연결 바꾸기로 고칠 수 있어요.</p>');
}
function draw(D, root) {
  const N = [], E = []; let row = 0, deep = 0;
  const put = (n, col) => {
    deep = Math.max(deep, col); const me = { n, col, y: 0 }; N.push(me); const ys = [];
    n.c.forEach(c => { const k = put(c, col + 1); ys.push(k.y); E.push([me, k, c.amt, c.t]); });
    if (n.end) { me.y = row; row += 1; const v = { n: { t: 'n', r: n.r, end: n.end }, col: -1, y: me.y }; N.push(v); E.push([me, v, n.end.v || n.amt, 'n']); }
    else if (!n.c.length) { me.y = row; row += 1; } else me.y = (ys[0] + ys[ys.length - 1]) / 2;
    return me;
  };
  put(root, 0);
  const cols = deep + (N.some(x => x.col < 0) ? 2 : 1), W = 100 / cols, bw = W * .76, RH = 82, top = 8, gap = (W - bw) * cols / Math.max(1, cols - 1), step = bw + gap, h = row * RH + top;
  N.forEach(x => { if (x.col < 0) x.col = cols - 1; x.l = x.col * step; x.c = top + x.y * RH + 31; });
  const mx = Math.max(...E.map(e => e[2]), 1), th = v => Math.max(4, 30 * Math.sqrt(v / mx)), COL = { b: 'var(--f4-blueb)', s: 'var(--f4-redb)', n: 'var(--f4-greenb)' };
  const paths = E.map(([a, b, v, k]) => { const x1 = a.l + bw, x2 = b.l, m = (x1 + x2) / 2, w = th(v) / 2;
    return `<path d="M${x1} ${a.c - w}C${m} ${a.c - w} ${m} ${b.c - w} ${x2} ${b.c - w}V${b.c + w}C${m} ${b.c + w} ${m} ${a.c + w} ${x1} ${a.c + w}Z" fill="${COL[k]}" opacity=".55"/>`; }).join('');
  const box = x => { const n = x.n, r = n.r, at = `style="left:${x.l.toFixed(2)}%;width:${bw.toFixed(2)}%;top:${x.c - 31}px"`;
    const [v, s] = n.t === 's' ? [D.M(n.amt), r.w + '에 팔았어요' + (n.more ? ' · 뒤에 더 있어요' : '')] : n.t === 'b' ? [D.M(n.amt), r.w + '에 샀어요'] : n.end.here ? [n.end.v ? D.M(n.end.v) : '모름', '지금 우리 선수'] : ['없음', '이적료 없이 떠났어요'];
    return `<div class="f4-nd ${n.t}" ${at} title="${esc(r.n)} · ${esc(v)} · ${esc(s)}"><div><b>${esc(H.lastName(r.n))}</b><strong>${esc(v)}</strong></div><small>${esc(s)}</small></div>`; };
  return `<div class="f4-tw" tabindex="0" aria-label="돈이 이어진 그림"><div class="f4-tree" style="height:${h}px;min-width:${cols * 190}px;max-width:${cols * 330}px;margin-top:14px"><svg viewBox="0 0 100 ${h}" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>${N.map(box).join('')}</div></div>`;
}
function linkForm(D, root) {
  const inTree = new Set(), wins = new Set(), walk = n => { if (n.t === 'b') inTree.add(n.r.k); else wins.add(n.r.w); n.c.forEach(walk); }; walk(root);
  const L = D.B.filter(b => inTree.has(b.k) || wins.has(b.w)).sort((a, b) => day(a.date).localeCompare(day(b.date)));
  if (!L.length) return '<p class="f4-sub" style="margin-top:10px">같은 이적시장에 돈을 주고 산 선수가 없어요.</p>';
  return '<div class="f4-lk">' + L.map(b => { const S = D.S.filter(s => s.n !== b.n && (s.w === b.w || (days(s.date, b.date) >= 0 && days(s.date, b.date) <= 400)));
    return `<label><span><b>${esc(b.n)}</b> <span class="f4-sub">${esc(b.w)} ${D.M(b.amt)}</span></span><select data-f4link="${esc(b.k)}"><option value="">다른 돈으로 샀어요</option>${S.map(s => `<option value="${esc(s.k)}"${D.to[b.k] === s.k ? ' selected' : ''}>${esc(s.n)} 판 돈 ${D.M(s.amt)} (${esc(s.w)})</option>`).join('')}</select></label>`; }).join('') + '</div>';
}

// ═════ 감독의 눈, 비서의 눈 ═════
const eyeKey = d => Y.careerKey(d, 'eyes'), GRACE = 60, MAXOPEN = 4;
function eyesGet(d) { const s = Y.loadJson(eyeKey(d), null); return s && Array.isArray(s.list) ? s : { v: 1, list: [] }; }
function eyesSave(d, s) { if (s.list.length > 40) s.list = s.list.slice(-40); Y.saveJson(eyeKey(d), s); }
function half(t) { const x = new Date(day(t) + 'T00:00:00Z'), m = x.getUTCDate(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + 6); x.setUTCDate(Math.min(m, new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate())); return x.toISOString().slice(0, 10); }
// What is known of a picked man today and on which day it was read. Ours: the squad; others: the scouting pool's own record.
function known(d, w, pool) {
  const sq = w.id != null && (d.squad || []).find(p => String(p.id) === String(w.id)), mid = r => { const a = Y.parseMoney(r.valueMin), b = Y.parseMoney(r.valueMax); return a != null && b != null ? (a + b) / 2 : a ?? b ?? null; };
  if (sq) return { at: day(d.gameDate), v: mid(sq), r: +sq.rating || null, a: +sq.apps || 0, c: d.club };
  const e = pool[w.k]; if (!e || !e.raw) return null;
  return { at: day(e.l), v: mid(e.raw), r: +e.raw.rating || null, a: +e.raw.apps || 0, c: e.c || e.raw.club || '' };
}
function trail(d, w, from, pool) { return (pool[w.k]?.h || []).filter(p => p[1] > 0 && day(p[0]) > day(from)).map(p => [day(p[0]), p[1]]); }
function verdict(q, me, ai) {
  const same = q.s === q.s1, ap = (w, n) => same && n.a >= w.a ? n.a - w.a : n.a, cmp = (x, y, by) => x == null || y == null || Math.abs(x - y) < by ? 0 : x > y ? 1 : -1;
  const up = (w, n) => w.v > 0 && n.v > 0 ? n.v / w.v - 1 : null, A = [ap(q.me, me), ap(q.ai, ai)];
  const w = [cmp(up(q.me, me), up(q.ai, ai), .03), cmp(me.a >= 5 ? me.r : null, ai.a >= 5 ? ai.r : null, .05), cmp(A[0], A[1], 2)], t = w[0] + w[1] + w[2];
  return { w, apps: A, res: t > 0 ? 'me' : t < 0 ? 'ai' : 'draw' };
}
function tick(d) {
  if (!d || !d.club || !d.gameDate || Y.matchOn()) return;
  const s = eyesGet(d), now = day(d.gameDate); let changed = false, pool = null;
  // an earlier save of the same career was loaded: picks made after today did not happen
  const keep = s.list.filter(q => day(q.t) <= now); if (keep.length !== s.list.length) { s.list = keep; changed = true; }
  s.list.forEach(q => {
    if (q.res && day(q.done) > now) { delete q.res; delete q.done; delete q.end; changed = true; }
    if (q.res || now < q.due) return;
    pool = pool || Y.loadJson(Y.careerKey(d, 'scpool'), {})?.p || {};
    const me = known(d, q.me, pool), ai = known(d, q.ai, pool), fresh = me && ai && me.at >= q.due && ai.at >= q.due;
    if (!fresh && days(q.due, now) < GRACE) return;
    q.done = now; q.s1 = d.season; changed = true;
    if (!fresh) { q.res = 'draw'; q.end = null; q.miss = [!(me && me.at >= q.due), !(ai && ai.at >= q.due)]; return; }
    const v = verdict(q, me, ai); q.res = v.res;
    q.end = { w: v.w, a: v.apps, me, ai, h: [q.me, q.ai].map((w, i) => [[q.t, w.v], ...trail(d, w, q.t, pool).filter(p => p[0] < now), [now, (i ? ai : me).v]].filter(p => p[1] > 0)) };
  });
  if (changed) eyesSave(d, s);
}
function spark(h, c) {
  if (!h || h.length < 2) return '';
  const v = h.map(p => p[1]), t0 = Date.parse(h[0][0]), t1 = Math.max(Date.parse(h[h.length - 1][0]), t0 + 1), lo = Math.min(...v) * .85, hi = Math.max(...v) * 1.08, X = p => 6 + (Date.parse(p[0]) - t0) / (t1 - t0) * 288, Yv = p => 66 - (p[1] - lo) / (hi - lo || 1) * 56, last = h[h.length - 1];
  return `<svg viewBox="0 0 300 74" preserveAspectRatio="none" role="img" aria-label="몸값 변화"><path d="M0 72H300" stroke="var(--f4-line)" vector-effect="non-scaling-stroke"/><polyline points="${h.map(p => X(p).toFixed(1) + ',' + Yv(p).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="M${X(last)} ${Yv(last)}h.01" stroke="${c}" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
const posKo = k => ({ GK: '골키퍼', CB: '중앙 수비', LB: '왼쪽 수비', RB: '오른쪽 수비', CDM: '수비형 미드필더', CM: '중앙 미드필더', CAM: '공격형 미드필더', LW: '왼쪽 윙', RW: '오른쪽 윙', ST: '공격수' }[k] || k);
const $m = v => v > 0 ? Y.moneyShown(v) : '모름';
function duel(q) {
  const same = q.s === q.s1, e = q.end, side = (w, i) => { const n = i ? e?.ai : e?.me, win = q.res === (i ? 'ai' : 'me'), good = j => e && e.w[j] === (i ? -1 : 1) ? ' class="w"' : '', kv = (a, b, j) => `<div class="f4-kv"><span>${a}</span><b${good(j)}>${b}</b></div>`;
    return `<div class="f4-side${i ? ' ai' : ''}${win ? ' win' : ''}"><header><span class="${i ? 'blue' : 'gold'}">${i ? '비서가' : '감독이'} 고른 선수</span>${win ? '<u>승</u>' : ''}</header><b>${esc(w.n)}</b><small class="f4-sub">${esc(n?.c || w.c || '')}</small>`
      + (e ? spark(e.h[i], i ? 'var(--f4-blueb)' : 'var(--f4-gold)') + kv('몸값', `${$m(w.v)}에서 ${$m(n.v)}`, 0) + kv('시즌 평점', n.r ? f2(n.r) : '없음', 1) + kv(same ? '고른 뒤 출전' : '이번 시즌 출전', e.a[i] + '경기', 2)
        : `<p class="f4-sub" style="margin-top:8px">${q.miss?.[i] ? '열리는 날까지 새 기록을 받지 못했어요.' : '새 기록이 있어요.'}</p>`) + '</div>'; };
  return side(q.me, 0) + side(q.ai, 1);
}
function eyes(d) {
  if (Y.matchOn()) return '';
  tick(d);
  const s = eyesGet(d), done = s.list.filter(q => q.res), open = s.list.filter(q => !q.res), me = done.filter(q => q.res === 'me').length, ai = done.filter(q => q.res === 'ai').length;
  const cur = done.find(q => q.i === UI.duel) || done[done.length - 1]; let h = head('감독의 눈, 비서의 눈', '한 자리에 한 명씩 고르고 반년 뒤에 누가 더 잘 봤는지 열어요');
  if (cur) {
    const say = cur.res === 'me' ? '이번엔 감독님 눈이 더 좋았어요.' : cur.res === 'ai' ? '이번엔 제가 맞혔네요.' : cur.end ? '이번엔 비겼네요.' : '새 기록이 모자라서 무승부로 뒀어요.';
    h += `<p style="font-size:15px;font-weight:700;margin-bottom:10px">${posKo(cur.pos)}, ${md(cur.t)}에 고른 두 명 <span class="f4-sub" style="font-weight:400">${md(cur.done)}에 열었어요</span></p><div class="f4-duel">${duel(cur)}<aside><small class="f4-sub">지금까지</small><div class="f4-big"><span class="gold">${me}</span><em>대</em><span class="blue">${ai}</span></div><div class="f4-sq">${done.slice(-16).map(q => `<button type="button" class="${q.res}${q === cur ? ' on' : ''}" data-f4duel="${q.i}" title="${posKo(q.pos)} · ${esc(q.me.n)} 대 ${esc(q.ai.n)}" aria-label="${posKo(q.pos)} ${q.res === 'me' ? '감독 승' : q.res === 'ai' ? '비서 승' : '무승부'}">${q.res === 'me' ? '감' : q.res === 'ai' ? '비' : '무'}</button>`).join('')}</div><p><b>비서</b><br>${say}</p></aside></div>`;
  }
  if (open.length) h += '<div style="margin:12px 0;max-width:1180px">' + open.map(q => `<div class="f4-op"><span><b>${posKo(q.pos)}</b> · 감독 <b class="gold">${esc(q.me.n)}</b> 대 비서 <b class="blue">${esc(q.ai.n)}</b></span><span class="f4-sub">${day(d.gameDate) >= q.due ? '두 선수의 새 기록을 기다려요' : md(q.due) + '에 열려요'}</span>${day(q.t) === day(d.gameDate) ? `<button type="button" class="f4-btn" data-f4undo="${q.i}">취소</button>` : ''}</div>`).join('') + '</div>';
  const slots = Y.scSlots(d) || [];
  if (!UI.open) h += `<div class="f4-acts">${open.length >= MAXOPEN ? `<p class="f4-sub">한 번에 ${MAXOPEN}자리까지 겨뤄요. 먼저 고른 자리가 열리면 새로 고를 수 있어요.</p>` : `<button type="button" class="f4-btn${cur || open.length ? '' : ' go'}" data-f4open>${cur || open.length ? '다른 자리 고르기' : '한 명 고르기'}</button>`}</div>`;
  else {
    const free = slots.filter(x => !open.some(q => q.pos === x.k)), sl = free.find(x => x.k === UI.slot);
    h += `<p style="margin:14px 0 8px;font-weight:700">어느 자리를 겨뤄 볼까요?</p><div class="f4-chips">${free.map(x => `<button type="button" data-f4slot="${x.k}" class="${x === sl ? 'on' : ''}" aria-pressed="${x === sl}">${posKo(x.k)}</button>`).join('')}<button type="button" data-f4open>닫기</button></div>`;
    if (sl) { const L = cands(d, sl).slice(0, 8); h += L.length < 2 ? '<p class="f4-sub">이 자리에는 몸값까지 아는 후보가 두 명이 안 돼요. 다른 자리를 골라 주세요.</p>' : `<p class="f4-sub" style="margin-bottom:8px">감독님이 볼 선수를 눌러 주세요. 비서는 남은 후보 가운데 추천도가 가장 높은 선수를 골라요.</p><div class="f4-cand">${L.map(r => `<button type="button" data-f4pick="${esc(r.pl.key)}"><b>${esc(r.pl.name)}</b><small>${esc([r.pl.age ? r.pl.age + '세' : '', r.pl.club].filter(Boolean).join(' · '))}</small><small>${esc(Y.scMoneyText(r.pl))} · 추천도 ${Math.round(r.ev.total)}</small></button>`).join('')}</div>`; }
  }
  return wrap('eyes', h + '<p class="f4-note">몸값이 얼마나 올랐는지, 시즌 평점, 출전 경기 가운데 더 많이 앞선 쪽이 이겨요. 두 선수를 FM 영입 명단에 두면 기록이 계속 들어와요. 여는 날부터 60일 안에 새 기록이 없으면 무승부예요. 코인은 걸리지 않아요.</p>').replace('class="f4"', 'class="f4 f4-eyes"');
}
function cands(d, slot) { return Y.scRank(d, slot, 'now').filter(r => r.pl.value > 0 && r.pl.raw?.id != null && !r.ev.wb && !Y.scBlocked(r.pl) && r.ev.total != null).sort((a, b) => b.ev.total - a.ev.total); }
function choose(d, key) {
  const slot = Y.scSlots(d).find(x => x.k === UI.slot), L = slot ? cands(d, slot) : [], a = L.find(r => r.pl.key === key), b = L.find(r => r.pl.key !== key); if (!a || !b) return;
  const s = eyesGet(d), w = r => ({ k: r.pl.key, id: r.pl.raw.id, n: r.pl.name, c: r.pl.club || '', v: r.pl.value, r: r.pl.rating || null, a: r.pl.raw.apps || 0 });
  s.list.push({ i: s.list.reduce((m, q) => Math.max(m, q.i), 0) + 1, pos: slot.k, t: day(d.gameDate), s: d.season, due: half(d.gameDate), me: w(a), ai: w(b) });
  eyesSave(d, s); UI.open = false; UI.slot = '';
}

// ═════ clicks ═════
function again(id) {
  const x = document.getElementById('f4-' + id), d = Y.state.data; if (!x || !d) return;
  const t = document.createElement('div'); t.innerHTML = id === 'foes' ? foes(d) : id === 'eyes' ? eyes(d) : id === 'money' ? money(d) : versus(d);
  const at = x.contains(document.activeElement) && document.activeElement, mark = at && [...at.attributes].find(a => /^data-f4/.test(a.name)), n = t.firstElementChild; if (!n) return; x.replaceWith(n);
  if (mark) [...n.querySelectorAll('[' + mark.name + ']')].find(q => q.getAttribute(mark.name) === mark.value)?.focus({ preventScroll: true });   // keyboard users stay where they were
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.f4 button'), d = Y.state.data; if (!b || !d) return; const v = b.dataset;
  if (v.f4foe != null) { UI.foe = v.f4foe; UI.goals = false; again('foes'); }
  else if (v.f4games != null) { UI.goals = !UI.goals; again('foes'); }
  else if (v.f4match) { Y.state.mcSel = v.f4match; Y.state.mcDirect = true; Y.navGo('analysis'); }
  else if (v.f4add) { const s = Y.scStore(d), pl = Y.scModel(d).all.find(x => x.key === v.f4add); if (pl && !s.board[pl.key]) { s.board[pl.key] = { st: 'watch', pr: 0, name: pl.name, t: d.gameDate, own: 1 }; Y.scSave(d, s); Y.state.scS = s; } again('foes'); }
  else if (v.f4file) { Y.state.scMapJump = v.f4file; Y.navGo('scout@today'); }
  else if (v.f4row) { const r = Y.mods.ledger.rows(d).find(r => r.k === v.f4row); if (r) Y.mods.ledger.openReview(r); }
  else if (v.f4sale != null) { UI.sale = v.f4sale; UI.links = false; again('money'); }
  else if (v.f4links != null) { UI.links = !UI.links; again('money'); }
  else if (v.f4open != null) { UI.open = !UI.open; UI.slot = ''; again('eyes'); }
  else if (v.f4slot) { UI.slot = v.f4slot; again('eyes'); }
  else if (v.f4pick) { choose(d, v.f4pick); again('eyes'); }
  else if (v.f4duel) { UI.duel = +v.f4duel; again('eyes'); }
  else if (v.f4undo) { const s = eyesGet(d); s.list = s.list.filter(q => q.i !== +v.f4undo); eyesSave(d, s); again('eyes'); }
});
document.addEventListener('change', e => {
  const b = e.target.closest?.('[data-f4link]'), d = Y.state.data; if (!b || !d) return;
  const s = links(d), cur = UI.sale; Object.assign(s.l, deals(d).to); s.l[b.dataset.f4link] = b.value;   // every other line stays as it was shown
  const have = new Set(Y.mods.ledger.rows(d).map(r => r.k)); Object.keys(s.l).forEach(k => { if (!have.has(k)) delete s.l[k]; });
  Y.saveJson(treeKey(d), s); UI.sale = cur || document.querySelector('#f4-money .f4-chips .on')?.dataset.f4sale || null; again('money');
});
Y.mods.fun4 = { foes, versus, money, eyes, tick };
})();
