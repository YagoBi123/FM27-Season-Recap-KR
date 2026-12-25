/* Yagobi 6 — ⚖️ 선수 비교 (cmp-v2, jacob 12-12 "우리팀선수랑 다른팀선수 비교하거나 · 다른팀 선수 둘을 비교하거나" +
   FM 비교 화면 사진 5장 "근데 보기 안좋아서" + "우리는 훨씬 더 보기좋고 우리만의 업그레이드를더해서" + "추가로 더 보면좋을정보들").
   Lazy: loaded when 이적시장 › 스카우팅 › 영입 보드 › ⚖️ 비교 opens (or when ⚖️ 담기 is pressed somewhere).
   Any 2–4 players from every pool the scouting desk already has (우리 팀 · 영입 명단 · 스카우트 보고 · FM 검색 · 🌍 전체 선수 · 지난 기록).
   One screen instead of FM's 5 tabs: hero cards → 비서 한 줄 → 능력치 모양 · 우리 전술에 넣으면 · 돈과 시간 → 차이 큰 능력치부터 (rest folded)
   · 이번 시즌 기록 (only rows somebody has) · 더 볼 것 (리그 수준 · 컨디션 · 사기 · 능력치 추세 · 보고 · 딱지).
   Numbers come from the one calculator (scEval / scSlots in app.js, passed in as H). Visible values only: no hidden attributes.
   Nothing is written to FM; the picks live in state.scCmp (and careerKey 'cmp' so they survive a restart). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.cmp) return;
  var COLS = ['#38bdf8', '#f59e0b', '#22c55e', '#e879f9'];
  var CSS = ''
    + '.cmp-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px}.cmp-top h3{margin:0;font-size:16px}'
    + '.cmp-pick{display:inline-flex;align-items:center;gap:6px;padding:3px 6px 3px 10px;border-radius:999px;border:1.5px solid var(--line);background:var(--card);font-size:13px;font-weight:700}'
    + '.cmp-pick button{border:0;background:none;color:var(--muted);cursor:pointer;font-size:13px;padding:0 4px}'
    + '.cmp-find{position:relative;margin-left:auto;min-width:280px;flex:0 1 340px}.cmp-find input{width:100%;padding:7px 12px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--text);font:inherit;font-size:13px}'
    + '.cmp-res{position:absolute;z-index:30;left:0;right:0;top:calc(100% + 4px);background:var(--card);border:1px solid var(--line);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.35);max-height:340px;overflow:auto}'
    + '.cmp-res button{display:grid;grid-template-columns:1fr auto;gap:8px;width:100%;text-align:left;padding:7px 12px;border:0;border-top:1px solid var(--line);background:none;color:var(--text);cursor:pointer;font:inherit;font-size:13px}.cmp-res button:first-child{border-top:0}'
    + '.cmp-res button:hover,.cmp-res button.on{background:var(--soft)}.cmp-res small{color:var(--muted);font-size:12px}.cmp-res p{margin:0;padding:10px 12px;color:var(--muted);font-size:13px}'
    + '.cmp-hero{display:grid;gap:10px;align-items:stretch}.cmp-hero.n2{grid-template-columns:minmax(0,1fr) 54px minmax(0,1fr)}'
    + '.cmp-vs{display:grid;place-items:center}.cmp-vs b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--soft);border:1px solid var(--line);color:var(--muted);font-size:14px}'
    + '.cmp-pc{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px 12px;align-items:center;align-content:start;border-top:3px solid var(--c);margin:0;padding:12px 14px}'
    + '.cmp-pc .face{width:64px;height:64px;border-radius:50%;border:2px solid var(--c)}.cmp-pc .cmp-nm{font-size:17px;font-weight:800;display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--c)}'
    + '.cmp-pc .cmp-nm span{color:var(--text)}.cmp-tag{font-size:12px;font-weight:700;padding:2px 7px;border-radius:6px;background:var(--soft);color:var(--muted)}.cmp-tag.us{color:var(--c)}'
    + '.cmp-pc .cmp-sub{color:var(--muted);font-size:13px;margin-top:2px}.cmp-facts{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr) minmax(0,.9fr) minmax(0,.8fr);gap:6px;margin-top:2px}'
    + '.cmp-facts div{background:var(--soft);border-radius:8px;padding:5px 8px;min-width:0}.cmp-facts small{display:block;font-size:12px;color:var(--muted)}.cmp-facts b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}'
    + '.cmp-say{margin:10px 0;padding:10px 14px;border-radius:10px;border:1px solid var(--uic3_16_2,#6b5520);background:rgba(245,184,46,.08);font-size:14px;line-height:1.55}'
    + '.cmp-g3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr) minmax(0,1fr);gap:10px;align-items:stretch}.cmp-g3>.card,.cmp-g2>.card,.cmp-g2>div>.card{margin:0}'
    + '.cmp-g2{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:10px;margin-top:10px;align-items:start}.cmp-g2>div{display:grid;gap:10px}'
    + '.cmp-card h3{margin:0 0 8px;font-size:15px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.cmp-card h3 small{font-size:12px;color:var(--muted);font-weight:500}'
    + '.cmp-lg{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted)}.cmp-lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}'
    + '.cmp-radar{width:100%;height:auto;max-height:300px;display:block}.cmp-radar text{font-size:12.5px;fill:var(--muted)}.cmp-radar .g{fill:none;stroke:var(--line)}'
    + '.cmp-pitch{position:relative;height:252px;border-radius:8px;background:var(--pitch,#183121);border:1px solid rgba(255,255,255,.08);margin:0 0 8px;overflow:hidden}'
    + '.cmp-pitch:before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px solid rgba(255,255,255,.1)}'
    + '.cmp-sp{position:absolute;transform:translate(-50%,-50%);text-align:center;font-size:11px;line-height:1.15;color:#c9d6cd;white-space:nowrap}'
    + '.cmp-sp i{display:block;width:14px;height:14px;margin:0 auto 1px;border-radius:50%;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25)}'
    + '.cmp-sp.on i{width:18px;height:18px;background:transparent;border:3px solid var(--c)}.cmp-sp.on{z-index:2}.cmp-sp.on span{display:inline-block;background:rgba(10,16,12,.85);border-radius:5px;padding:0 4px}.cmp-sp.on b{color:#fff;font-size:12px}'
    + '.cmp-fit{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;font-size:13px;padding:5px 0;border-top:1px solid var(--line)}.cmp-fit:first-of-type{border-top:0}'
    + '.cmp-fit b{color:var(--c)}.cmp-fit em{font-style:normal;font-weight:800}.cmp-fit small{grid-column:1/-1;color:var(--muted);font-size:12px}'
    + '.cmp-mrow{display:grid;grid-template-columns:78px minmax(0,1fr);gap:8px;align-items:center;margin:6px 0}.cmp-mrow>span{color:var(--muted);font-size:13px}'
    + '.cmp-mb{display:grid;gap:3px}.cmp-mb div{display:grid;grid-template-columns:minmax(0,1fr) 124px;gap:6px;align-items:center;font-size:13px}.cmp-mb b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cmp-bar{height:9px;background:var(--soft);border-radius:5px;position:relative;overflow:hidden}.cmp-bar i{position:absolute;top:0;bottom:0;border-radius:5px;background:var(--c)}'
    + '.cmp-bar.l i{right:0}.cmp-bar.r i,.cmp-mb .cmp-bar i{left:0}'
    + '.cmp-note{font-size:12px;color:var(--muted);margin:6px 0 0;line-height:1.45}'
    + '.cmp-cnt{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:6px;margin-bottom:8px}.cmp-cnt div{background:var(--soft);border-radius:8px;padding:5px;text-align:center;font-size:12px;color:var(--muted)}.cmp-cnt b{display:block;font-size:18px}'
    + '.cmp-bf{display:grid;grid-template-columns:32px minmax(0,1fr) 92px minmax(0,1fr) 32px;align-items:center;gap:6px;padding:2px 0;font-size:13px}'
    + '.cmp-bf .v{font-weight:800;text-align:center;font-variant-numeric:tabular-nums;border-radius:5px}.cmp-bf .v.w{background:rgba(63,191,127,.18);color:var(--uic5_14_1,#3fbf7f)}.cmp-bf .k{text-align:center;font-size:13px}'
    + '.cmp-tb{width:100%;border-collapse:collapse;font-size:13px}.cmp-tb th,.cmp-tb td{padding:4px 6px;border-bottom:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums}.cmp-tb th:first-child,.cmp-tb td:first-child{text-align:left;color:var(--muted);font-weight:500}'
    + '.cmp-tb td.w{font-weight:800;color:var(--uic5_14_1,#3fbf7f)}.cmp-tb td.na{color:var(--muted)}'
    + '.cmp-avg{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin-top:8px}.cmp-avg div{background:var(--soft);border-radius:8px;padding:5px 8px;font-size:12px;color:var(--muted)}.cmp-avg b{font-size:14px}.cmp-avg .cmp-avgh{background:none;padding-left:0;font-weight:700}'
    + '.cmp-card details{margin-top:6px}.cmp-card details>summary{cursor:pointer;font-size:13px;color:var(--muted);padding:6px 10px;border:1px dashed var(--line);border-radius:8px;list-style:none}'
    + '.cmp-full{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px;margin-top:8px}.cmp-full h5{grid-column:1/-1;margin:6px 0 0;font-size:12px;color:var(--muted)}'
    + '.cmp-fr{display:grid;grid-template-columns:minmax(0,1fr) repeat(var(--n),30px);gap:4px;font-size:13px;align-items:center}.cmp-fr b{text-align:center;font-variant-numeric:tabular-nums}.cmp-fr b.w{color:var(--uic5_14_1,#3fbf7f)}'
    + '.cmp-none{padding:6px 10px;border-radius:8px;background:var(--soft);font-size:13px;margin-bottom:6px}'
    + '.cmp-more{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:10px}.cmp-more h4{margin:0 0 4px;font-size:13px;color:var(--c)}.cmp-more ul{margin:0;padding-left:16px;font-size:13px;line-height:1.6}.cmp-more li.m{color:var(--uic1_15_1,#ff8a8f)}'
    + '.cmp-empty{padding:26px;text-align:center;color:var(--muted)}.cmp-empty b{display:block;font-size:15px;color:var(--text);margin-bottom:6px}'
    + '.cmp-pairs{margin-top:14px}.cmp-pairs>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(max(300px,30%),1fr));gap:10px}.cmp-pairs button{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:4px 12px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--soft);color:var(--ink);font:inherit;cursor:pointer;text-align:left}.cmp-pairs button:hover,.cmp-pairs button:focus-visible{border-color:var(--acc)}.cmp-pairs em{grid-column:1/-1;font-style:normal;font-size:12px;font-weight:700;color:var(--acc)}.cmp-pairs span{min-width:0}.cmp-pairs span:last-child{text-align:right}.cmp-pairs b{display:block;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cmp-pairs small{font-size:12px;color:var(--muted)}.cmp-pairs i{font-style:normal;font-size:12px;color:var(--muted)}'
    + '@media (max-width:1250px){.cmp-g3{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cmp-g3>.cmp-money{grid-column:1/-1}.cmp-mg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 24px}.cmp-g2{grid-template-columns:minmax(0,1fr)}}'
    + '@media (max-width:900px){.cmp-g3{grid-template-columns:minmax(0,1fr)}.cmp-mg{grid-template-columns:minmax(0,1fr)}.cmp-hero.n2{grid-template-columns:minmax(0,1fr)}.cmp-vs{display:none}.cmp-facts{grid-template-columns:repeat(2,minmax(0,1fr))}}';
  function css() { if (document.getElementById('cmp-css')) return; var s = document.createElement('style'); s.id = 'cmp-css'; s.textContent = CSS; document.head.appendChild(s); }

  // 야고비 8묶음 (FM의 레이더처럼 8가지, 보이는 능력치 평균)
  var AX = [['수비', ['Tackling', 'Marking', 'Positioning', 'Concentration']], ['신체', ['Strength', 'Stamina', 'Balance', 'NaturalFitness']], ['스피드', ['Pace', 'Acceleration', 'Agility']], ['시야', ['Vision', 'Passing', 'Decisions']],
    ['공격', ['Finishing', 'Movement', 'Composure', 'LongShots']], ['기술', ['Technique', 'FirstTouch', 'Dribbling', 'Crossing']], ['공중볼', ['Heading', 'JumpingReach']], ['정신력', ['Determination', 'WorkRate', 'Teamwork', 'Bravery', 'Aggression', 'Leadership']]];
  var AXG = [['선방', ['Reflexes', 'OneOnOnes']], ['핸들링', ['Handling']], ['공중', ['CommandOfArea', 'AerialReach']], ['킥', ['Kicking', 'Throwing', 'Passing']], ['판단', ['Decisions', 'Positioning', 'Concentration', 'Anticipation']], ['스피드', ['Pace', 'Acceleration', 'Agility']], ['정신', ['Composure', 'Determination', 'Bravery']], ['소통', ['Communication']]];
  var CATS = [['기술', ['Technique', 'Finishing', 'Dribbling', 'Marking', 'LongShots', 'Crossing', 'Tackling', 'Passing', 'FirstTouch', 'Heading']], ['세트피스', ['LongThrows', 'Corners', 'PenaltyTaking', 'FreeKicks']],
    ['정신', ['Bravery', 'Leadership', 'Positioning', 'Determination', 'Vision', 'Anticipation', 'Movement', 'Aggression', 'Concentration', 'Flair', 'Composure', 'Teamwork', 'Decisions', 'WorkRate']], ['신체', ['Acceleration', 'Balance', 'Strength', 'Agility', 'JumpingReach', 'Pace', 'Stamina', 'NaturalFitness']]];
  var CATG = [['골키퍼', ['Reflexes', 'Handling', 'OneOnOnes', 'CommandOfArea', 'AerialReach', 'Kicking', 'Throwing', 'Communication', 'RushingOut', 'TendencyToPunch', 'Eccentricity']], CATS[2], CATS[3], ['기술', ['FirstTouch', 'Passing', 'Technique']]];

  function avgOf(pl, ks) { if (!pl.attrs) return null; var v = ks.map(function (k) { return pl.attrs[k]; }).filter(function (x) { return x != null; }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null; }
  function lead(vals, low) { var ok = vals.filter(function (v) { return v != null; }); if (ok.length < 2) return null; var b = low ? Math.min.apply(null, ok) : Math.max.apply(null, ok); return ok.filter(function (v) { return v === b; }).length === ok.length ? null : b; }
  // The full tab, quick comparison and recommendation cards share these rows.
  // A position only changes which of the tab's public attributes are shown first.
  var wing = ['Vision','Passing','Dribbling','Crossing','Acceleration','Pace'];
  var back = ['Crossing','Tackling','Marking','Stamina','Acceleration','Passing'];
  var fields = {
    LW: wing, RW: wing, LB: back, RB: back,
    CB: ['Marking','Tackling','Heading','Strength','Positioning','JumpingReach'],
    CDM: ['Tackling','Positioning','Passing','Decisions','Teamwork','Stamina'],
    CM: ['Passing','Vision','FirstTouch','Decisions','Teamwork','Stamina'],
    CAM: ['Vision','Passing','FirstTouch','Dribbling','Technique','Decisions'],
    ST: ['Finishing','Movement','Composure','Heading','Acceleration','FirstTouch'],
    GK: ['Reflexes','Handling','Positioning','Concentration','Kicking','Agility']
  };
  function slotKeys(slot) {
    var k = slot && slot.k || slot;
    return Object.prototype.hasOwnProperty.call(fields, k) ? fields[k].slice() : [];
  }
  function categories(picks) {
    return picks.some(function (p) { return p.groups && p.groups[0] === 'GK'; }) ? CATG : CATS;
  }
  function differences(withA, cats) {
    var keys = []; cats.forEach(function (c) { c[1].forEach(function (k) { if (keys.indexOf(k) < 0 && withA.every(function (o) { return o.p.attrs[k] != null; })) keys.push(k); }); });
    var gap = keys.map(function (k) { var v = withA.map(function (o) { return o.p.attrs[k]; }); return { k: k, v: v, g: Math.max.apply(null, v) - Math.min.apply(null, v) }; }).sort(function (a, b) { return b.g - a.g; });
    var top = gap.filter(function (x) { return x.g >= 2; }).slice(0, withA.length === 2 ? 8 : 10);
    return { keys: keys, top: top };
  }
  function attributeRow(picks, k) {
    var values = picks.map(function (pl) { return pl.attrs && pl.attrs[k] != null ? pl.attrs[k] : null; });
    var b = lead(values);
    return { values: values, best: values.map(function (x) { return x != null && x === b; }) };
  }
  function compareRows(picks, selected, H) {
    if (!Array.isArray(picks) || !picks.length || picks.length > 4 || picks.some(function (pl) { return !pl || !pl.key; }) ||
        new Set(picks.map(function (pl) { return pl.key; })).size !== picks.length) return [];
    var cats = categories(picks), ks;
    if (Array.isArray(selected)) {
      ks = selected.filter(function (k, i) {
        return selected.indexOf(k) === i && cats.some(function (c) { return c[1].indexOf(k) >= 0; }) &&
          picks.some(function (pl) { return pl.attrs && pl.attrs[k] != null; });
      });
    } else {
      var withA = picks.filter(function (pl) { return pl.attrs; }).map(function (pl) { return { p: pl }; });
      if (withA.length < 2) return [];
      ks = differences(withA, cats).top.map(function (x) { return x.k; });
    }
    var label = H && H.scAttrKo || Y.attrKo, text = H && H.scAttrT || Y.scAttrT;
    return ks.map(function (k) {
      var row = attributeRow(picks, k);
      row.key = k; row.label = label ? label(k) : k;
      row.cells = picks.map(function (pl, i) {
        var x = row.values[i], best = row.best[i];
        return { id: pl.key, value: x, text: x == null ? '–' : pl.attrR && pl.attrR[k] && text ? text(pl, k) : String(x), best: best, mark: best ? '▲' : '' };
      });
      return row;
    });
  }
  function srcTxt(pl) { if (pl.mine) return '우리 팀'; var s = pl.src || {}; return s.list ? '영입 명단' : s.focus ? '스카우트 집중' : s.scouted ? '스카우트 보고' : s.search ? 'FM 검색' : s.world ? '🌍 전체 선수' : s.mem ? '지난 기록' : '다른 팀'; }

  function store(d) { try { return Y.careerKey(d, 'cmp'); } catch (e) { return 'yagobi.cmp'; } }
  // saved picks come back before anything reads or writes them (a ⚖️ press before the tab was ever drawn must not wipe them)
  function candidates(M, H, ref) { return Y.cmpCandidates(M, ref); }
  // Read old n<Name> picks once per save. Keep the former keys as a rollback snapshot.
  // An ambiguous name is a pending choice, never silently re-bound as the pool changes.
  function load(d, H, M) {
    var st = H.state, key = store(d);
    if (st.scCmpOwner !== key || !st.scCmp) {
      if (st.scCmpOwner && st.scCmpOwner !== key) st.scCmp = null;
      st.scCmpOwner = key; st.scCmpOld = {};
      try {
        var saved = JSON.parse(localStorage.getItem(key) || 'null');
        if (!st.scCmp && Array.isArray(saved)) st.scCmp = saved;
        st.scCmpOld = JSON.parse(localStorage.getItem(key + '.p3') || 'null') || {};
      } catch (e) { }
    }
    var keys = st.scCmp || [];
    if (!keys.some(function (k) { return k && k !== '-' && !/^i\d+$/.test(k); })) return;
    M = M || Y.cmpModel(d);
    var next = [], old = st.scCmpOld, pending = (old.pending || []).slice();
    keys.forEach(function (k) {
      if (!k || k === '-') return;
      if (!/^i\d+$/.test(k)) {
        var hits = candidates(M, H, k);
        if (hits.length === 1) k = hits[0].key;
        else { if (pending.indexOf(k) < 0) pending.push(k); return; }
      }
      if (next.indexOf(k) < 0) next.push(k);
    });
    if (JSON.stringify(next) === JSON.stringify(keys)) return;
    old.before = old.before || keys.slice(); old.pending = pending;
    try { localStorage.setItem(key + '.p3', JSON.stringify(old)); } catch (e) { return; }
    setPicks(d, H, next);
  }
  function pendingHtml(M, H) {
    var old = H.state.scCmpOld || {};
    return (old.pending || []).map(function (k) {
      var rows = candidates(M, H, k);
      return '<div class="card"><h3>이전 비교 목록 · ' + H.esc(rows.length ? rows[0].name : k.replace(/^n/, '')) + '</h3>'
        + '<p>' + (rows.length ? '비교할 선수를 선택하세요.' : '현재 목록에서 찾지 못했어요.') + '</p>'
        + rows.map(function (p) {
          var label = [p.age ? p.age + '세' : '나이 미상', p.pos || '자리 미상', p.club, p.raw.id != null ? 'ID ' + p.raw.id : 'ID 모름'].filter(Boolean);
          return '<button type="button" class="ghost" data-cmpold="' + H.esc(k) + '" data-cmpid="' + H.esc(p.key) + '"' + (p.raw.id == null ? ' disabled' : '') + '>' + H.esc(label.join(' · ')) + '</button>';
        }).join('') + '<button type="button" class="ghost" data-cmpold="' + H.esc(k) + '">목록에서 빼기</button></div>';
    }).join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cmpold]'); if (!b) return;
    var st = Y.state, d = st.data, old = st.scCmpOld, ref = b.getAttribute('data-cmpold'), k = b.getAttribute('data-cmpid');
    if (!d || st.scCmpOwner !== store(d) || !old || (old.pending || []).indexOf(ref) < 0) return;
    var M = Y.cmpModel(d), H = { state: st }, keys = picksOf(d, M, H).map(function (x) { return x.key; });
    if (k && keys.indexOf(k) < 0) {
      if (!candidates(M, H, ref).some(function (x) { return x.key === k && x.raw.id != null; })) return;
      if (keys.length >= 4) { b.textContent = '비교 목록에서 한 명을 먼저 빼 주세요'; return; }
      keys.push(k); setPicks(d, H, keys);
    }
    old.pending = old.pending.filter(function (item) { return item !== ref; });
    try { localStorage.setItem(store(d) + '.p3', JSON.stringify(old)); } catch (er) { }
    Y.renderScout();
  });
  function picksOf(d, M, H) {
    load(d, H, M); var st = H.state;
    var keys = (st.scCmp || []).filter(function (k) { return k && k !== '-'; }), by = Object.create(null);
    M.all.forEach(function (x) { by[x.key] = by[x.key] === undefined ? x : null; });
    return keys.map(function (k) { return by[k]; }).filter(Boolean).slice(0, 4);
  }
  function setPicks(d, H, keys) { H.state.scCmp = keys.length ? keys.slice(0, 4) : ['-']; try { localStorage.setItem(store(d), JSON.stringify(keys.slice(0, 4))); } catch (e) { } }
  // ⚖️ 담기 from anywhere (app.js data-cmpadd): adds the man, returns how many are picked now
  // P4. At capacity only an explicit choice can replace a pick. No writes on cancel, duplicates or a stale choice.
  function add(d, H, key, M, removeKey) {
    var picks, keys;
    if (M) {
      picks = picksOf(d, M, H);
      keys = picks.map(function (x) { return x.key; });
      if (!M.all.some(function (x) { return x.key === key; })) return { n: keys.length, invalid: true };
    } else {
      load(d, H);
      keys = (H.state.scCmp || []).filter(function (k) { return k && k !== '-'; });
    }
    if (!key || key === '-') return { n: keys.length, invalid: true };
    if (keys.indexOf(key) >= 0) return { n: keys.length, same: true };
    var idx = keys.indexOf(removeKey), out = null;
    if (keys.length >= 4) {
      if (idx < 0) return { n: keys.length, full: true };
      out = picks ? picks[idx].name : keys[idx];
      keys[idx] = key;
    } else keys.push(key);
    setPicks(d, H, keys);
    return { n: keys.length, out: out };
  }

  // 우리 전술의 어느 자리에서 볼지: 그 선수가 뛸 수 있는 자리 중 가장 약한 자리 (same as scOpen)
  function slotOf(H, slots, pl) { var s = slots.filter(function (x) { return pl.groups.indexOf(x.group) >= 0; }).sort(function (a, b) { return a.score - b.score; }); return s[0] || null; }

  function radar(picks, axes) {
    var n = axes.length, cx = 150, cy = 128, R = 92, pt = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * Math.max(0, Math.min(20, v || 0)) / 20; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); };
    var grid = [7, 14, 20].map(function (g) { return '<polygon class="g" points="' + axes.map(function (a, i) { return pt(i, g); }).join(' ') + '"/>'; }).join('');
    var vals = picks.map(function (p) { return axes.map(function (a) { return avgOf(p, a[1]); }); });
    var polys = picks.map(function (p, j) { return p.attrs ? '<polygon points="' + vals[j].map(function (v, i) { return pt(i, v); }).join(' ') + '" style="fill:' + COLS[j] + '30;stroke:' + COLS[j] + ';stroke-width:2"/>' : ''; }).join('');
    var lab = axes.map(function (a, i) { var ang = -Math.PI / 2 + i * 2 * Math.PI / n, c = Math.cos(ang), x = cx + (R + 14) * c, y = cy + (R + 12) * Math.sin(ang) + 4, col = vals.map(function (v) { return v[i]; }), b = lead(col);
      return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (Math.abs(c) < 0.3 ? 'middle' : c > 0 ? 'start' : 'end') + '">' + a[0] + ' ' + col.map(function (v, j) { return '<tspan style="fill:' + COLS[j] + (v != null && v === b ? ';font-weight:800' : '') + '">' + (v == null ? '?' : v) + '</tspan>'; }).join(' ') + '</text>'; }).join('');
    return '<svg class="cmp-radar" viewBox="-30 0 360 262">' + grid + polys + lab + '</svg>';
  }

  // cmp-pairs-v1: 아직 안 골랐을 때, 우리 팀에서 같은 자리를 다투는 두 사람을 바로 견줄 수 있게
  // fill3-v1: the pairs as data (선수 비교 opens with the first one already compared, mod-fill3)
  function pairList(M, picks) {
    var by = {}, me = picks[0], out = [];
    (M.mine || []).forEach(function (p) { var g = p.groups && p.groups[0]; if (g && p.minutes > 0) (by[g] = by[g] || []).push(p); });
    Object.keys(by).forEach(function (g) {
      var L = by[g].sort(function (a, b) { return b.minutes - a.minutes; });
      if (me) { if (me.groups && me.groups[0] === g) L.filter(function (p) { return p.key !== me.key; }).slice(0, 4).forEach(function (p) { out.push({ g: g, a: me, b: p, gap: 0 }); }); }
      else if (L.length > 1) { var i = L.length > 2 && (g === 'CB' || g === 'FB' || g === 'W' || g === 'CM') ? 1 : 0; out.push({ g: g, a: L[i], b: L[i + 1], gap: (L[i].minutes - L[i + 1].minutes) / L[i].minutes }); }   // 두 명이 뛰는 자리는 2번째와 3번째가 다툰다
    });
    return out.filter(function (o) { return o.a && o.b; }).sort(function (x, y) { return x.gap - y.gap; }).slice(0, 6);
  }
  function pairs(M, H, picks) {
    var esc = H.esc, out = pairList(M, picks);
    if (!out.length) return '';
    var one = function (p) { return '<span><b>' + esc(H.lastName(p.name)) + '</b><small>' + H.num(p.minutes || 0) + '분' + (p.rating ? ' · 평점 ' + H.num(p.rating, 2) : '') + '</small></span>'; };
    return '<div class="card cmp-pairs"><h3>바로 비교해 볼 만한 두 사람<small>우리 팀 같은 자리 · 출전 시간이 비슷한 순</small></h3><div>' + out.map(function (o) {
      return '<button type="button" data-cmppair="' + esc(o.a.key + '|' + o.b.key) + '"><em>' + esc((H.SC_GKO || {})[o.g] || o.g) + '</em>' + one(o.a) + '<i>vs</i>' + one(o.b) + '</button>'; }).join('') + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cmppair]'), d = Y.state.data; if (!b || !d) return;
    setPicks(d, { state: Y.state }, b.getAttribute('data-cmppair').split('|')); Y.renderScout();
  });
  function tab(d, M, H) {
    css();
    var esc = H.esc, picks = picksOf(d, M, H), n = picks.length, slots = H.scSlots(d);
    var head = '<div class="cmp-top"><h3>⚖️ 선수 비교 ' + n + '/4</h3>' + picks.map(function (p, j) { return '<span class="cmp-pick" style="border-color:' + COLS[j] + '">' + esc(H.lastName(p.name)) + '<button type="button" data-cmpdel="' + esc(p.key) + '" aria-label="빼기" title="비교에서 빼기">✕</button></span>'; }).join('')
      + '<div class="cmp-find"><input type="search" data-cmpq placeholder="' + (n < 4 ? '🔎 이름으로 선수 더하기 · 우리 팀 · 영입 명단 · 스카우트 · 🌍' : '비교 4/4 · 교체할 선수를 찾아보세요') + '" autocomplete="off"><div class="cmp-res" hidden></div></div></div>';
    var PL = n ? [] : pairList(M, picks);
    if (PL.length) return head + '<p class="cmp-note" style="margin:0 0 10px;text-align:left">우리 팀에서 출전 시간이 가장 비슷한 두 사람이에요. 다른 선수는 검색칸이나 선수 옆 ⚖️ 버튼으로 담으면 돼요.</p>' + Y.modPiece('fill3', 'cmp', [d, M, H, PL]);
    if (n < 2) return head + '<div class="card cmp-empty"><b>' + (n ? '한 명 더 골라 주세요' : '비교할 선수를 2명 이상 골라 주세요') + '</b>위 검색칸에 이름을 치거나, 선수단 · 스카우팅 · 찾기에서 선수 옆 <b style="display:inline">⚖️</b> 버튼을 누르면 여기로 담겨요.<br>우리 선수끼리, 다른 팀 선수끼리, 섞어서 모두 돼요.</div>' + pairs(M, H, picks);
    var cats = categories(picks), GK = cats === CATG, axes = GK ? AXG : AX;
    var info = picks.map(function (p) { var s = slotOf(H, slots, p), grp = s ? s.group : p.groups[0] || 'CM', ev = H.scEval(d, M, p, grp, null, 'now'), evF = H.scEval(d, M, p, grp, null, 'future'); return { p: p, s: s, grp: grp, ev: ev, evF: evF }; });
    var cs = function (j) { return ' style="--c:' + COLS[j] + '"'; };
    // ── hero cards
    var fact = function (k, v) { return '<div><small>' + k + '</small><b title="' + esc(v) + '">' + esc(v) + '</b></div>'; };
    var hero = info.map(function (o, j) { var p = o.p, r = p.raw || {};
      var sub = [r.club || (p.mine ? d.club : null), r.nation, p.age ? p.age + '세' : null, r.height || null, r.foot || null].filter(Boolean).map(esc).join(' · ');
      var pos = [p.pos || r.pos || '', H.SC_GKO[o.grp] ? H.SC_GKO[o.grp] + ' 기준' : ''].filter(Boolean).map(esc).join(' · ');
      var ct = r.contract ? String(r.contract).slice(0, 7).replace('-', '.') : '–';
      return '<div class="card cmp-pc"' + cs(j) + '>' + H.scFace(p, 'face') + '<div style="min-width:0"><div class="cmp-nm">' + esc(p.name) + ' <span class="cmp-tag' + (p.mine ? ' us' : '') + '">' + esc(srcTxt(p)) + '</span></div><div class="cmp-sub">' + sub + '</div><div class="cmp-sub">' + pos + '</div></div>'
        + '<div class="cmp-facts">' + fact('몸값', p.mine && !r.valueMin ? '–' : H.scMoneyText(p)) + fact('주급', String(H.scWageText(p) || '–').replace(/\s*p\/w$/, '')) + fact('계약', ct) + fact('등급', o.ev.total != null ? (H.scGrade(o.ev.total) || '–') + (p.attrs ? '' : ' (성적만)') : '–') + '</div></div>'; });
    var heroHtml = '<div class="cmp-hero' + (n === 2 ? ' n2' : '') + '" style="' + (n > 2 ? 'grid-template-columns:repeat(' + n + ',minmax(0,1fr))' : '') + '">' + (n === 2 ? hero[0] + '<div class="cmp-vs"><b>VS</b></div>' + hero[1] : hero.join('')) + '</div>';
    // ── 비서 한 줄
    var nm = function (o) { return '<b style="color:' + COLS[info.indexOf(o)] + '">' + esc(H.lastName(o.p.name)) + '</b>'; };
    var now = info.slice().sort(function (a, b) { return (b.ev.total || 0) - (a.ev.total || 0); })[0], fut = info.slice().sort(function (a, b) { return (b.evF.total || 0) - (a.evF.total || 0); })[0];
    var why = function (o) { if (!o.p.attrs) return o.p.rating ? '이번 시즌 평점 ' + H.num(o.p.rating, 2) : ''; var others = picks.filter(function (q) { return q !== o.p && q.attrs; }); if (!others.length) return '';
      var gaps = Object.keys(o.p.attrs).filter(function (k) { return cats.some(function (c) { return c[0] !== '세트피스' && c[1].indexOf(k) >= 0; }); }).map(function (k) { var best = Math.max.apply(null, others.map(function (q) { return q.attrs[k] || 0; })); return { k: k, v: o.p.attrs[k], g: o.p.attrs[k] - best }; }).filter(function (x) { return x.g >= 3; }).sort(function (a, b) { return b.g - a.g; }).slice(0, 2);
      return gaps.map(function (x) { return H.scAttrKo(x.k) + ' ' + x.v; }).join(' · '); };
    var say = '🧑‍💼 <b>지금 당장</b>은 ' + nm(now) + (why(now) ? ' (' + esc(why(now)) + ')' : '') + (fut === now ? ', <b>3년 뒤</b>를 봐도 ' + nm(fut) + '예요.' : '이에요. <b>3년 뒤</b>를 보면 ' + nm(fut) + (fut.p.age ? ' (' + fut.p.age + '세' + (why(fut) ? ' · ' + esc(why(fut)) : '') + ')' : '') + '예요.');
    var vals = info.filter(function (o) { return !o.p.mine && o.p.value > 0; }), mv = info.filter(function (o) { return o.p.value > 0; });
    if (mv.length >= 2) { var hi = mv.slice().sort(function (a, b) { return b.p.value - a.p.value; }), x = hi[0].p.value / hi[hi.length - 1].p.value; if (x >= 1.8) say += ' 몸값은 ' + nm(hi[0]) + '가 ' + nm(hi[hi.length - 1]) + '의 <b>약 ' + (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10) + '배</b>예요.'; }
    var blind = info.filter(function (o) { return !o.p.attrs; }); if (blind.length) say += ' ' + blind.map(nm).join(' · ') + '는 능력치를 아직 못 봐서 성적으로만 견줬어요.';
    if (GK && picks.some(function (p) { return p.groups[0] !== 'GK'; })) say += ' 골키퍼와 필드 선수는 능력치가 달라서 겹치는 것만 견줘요.';
    var zero = info.filter(function (o) { return !(o.p.minutes > 0); }); if (zero.length && zero.length < n) say += ' ' + zero.map(nm).join(' · ') + '는 이번 시즌 1군 기록이 없어요.';
    // ── 능력치 모양
    var anyA = picks.some(function (p) { return p.attrs; });
    var radarC = '<div class="card cmp-card"><h3>🕸️ 능력치 모양<small>보이는 능력치를 8묶음 평균으로</small></h3>' + (anyA ? radar(picks, axes) : '<p class="cmp-note">능력치를 본 선수가 없어요. FM에서 스카우트를 보내면 다음에 읽을 때 채워져요.</p>')
      + '<div class="cmp-lg">' + picks.map(function (p, j) { return '<span><i style="background:' + COLS[j] + '"></i>' + esc(H.lastName(p.name)) + (p.attrs ? '' : ' (능력치 모름)') + '</span>'; }).join('') + '<span>굵은 숫자 = 앞섬</span></div></div>';
    // ── 우리 전술에 넣으면
    var lay = []; try { lay = H.scLayout(slots); } catch (e) { lay = []; }
    lay.forEach(function (o) { o.hits = []; }); info.forEach(function (q, j) { if (!q.s) return; var c = lay.filter(function (z) { return z.s.k === q.s.k; }), o = c.filter(function (z) { return !z.hits.length; })[0] || c[0]; if (o) o.hits.push(j); });
    var spots = lay.map(function (o) { var st = o.s.st[o.i], h = o.hits;
      return '<div class="cmp-sp' + (h.length ? ' on' : '') + '" style="left:' + o.x + '%;top:' + Math.max(12, Math.min(90, o.y)) + '%' + (h.length ? ';--c:' + COLS[h[0]] : '') + '"><i' + (h.length > 1 ? ' style="box-shadow:0 0 0 3px ' + COLS[h[1]] + '"' : '') + '></i>' + (h.length ? h.map(function (j) { return '<b style="color:' + COLS[j] + '">' + esc(H.lastName(info[j].p.name)) + '</b>'; }).join(' · ').replace(/^/, '<span>') + '</span>' : esc(st ? H.lastName(st.name) : o.s.k)) + '</div>'; }).join('');
    var fits = info.map(function (o, j) { var p = o.p, s = o.s, st = s && s.st[0], starter = st && M.mine.filter(function (x) { return st.id != null ? x.key === 'i' + st.id : x.name === cleanN(st.name); }),
        same = starter && starter.length === 1 && starter[0], me = same && same.key === p.key, stP = !me && same, stE = stP ? H.scEval(d, M, stP, o.grp, null, 'now') : null;
      var g = o.ev.fit != null ? H.scGrade(o.ev.fit) : null, role = o.ev.role && H.SC_ROLES[o.ev.role] ? H.SC_ROLES[o.ev.role][0] : null, dv = stE && o.ev.total != null ? Math.round(o.ev.total - stE.total) : null;
      return '<div class="cmp-fit"' + cs(j) + '><span><b>' + esc(H.lastName(p.name)) + '</b> · ' + (s ? esc(H.scSlotName(d, s.k)) : '맞는 자리 없음') + (role ? ' · ' + esc(role) : '') + '</span><em>' + (g ? '전술 맞춤 ' + g : p.attrs ? '–' : '능력치 모름') + '</em>'
        + '<small>' + (me ? '지금 이 자리 주전이에요' : stP ? '지금 주전 ' + esc(H.lastName(stP.name)) + (dv != null ? (dv >= 5 ? '보다 <b style="color:var(--uic5_14_1,#3fbf7f)">▲ ' + dv + '점</b> 나아요' : dv <= -5 ? '보다 <b style="color:var(--uic1_15_1,#ff8a8f)">▼ ' + (-dv) + '점</b>' : '와 비슷해요') : '') : s ? '이 자리 주전이 비어 있어요' : '우리 전술에 이 포지션이 없어요') + '</small></div>'; }).join('');
    var tacC = '<div class="card cmp-card"><h3>🧭 우리 전술에 넣으면<small>' + esc(Y.formNow(d)) + ' · 그 선수가 설 수 있는 가장 약한 자리</small></h3>' + (lay.length ? '<div class="cmp-pitch">' + spots + '</div>' : '') + fits + '</div>';
    // ── 돈과 시간
    var mrow = function (label, arr, fmt) { var mx = Math.max.apply(null, arr.map(function (v) { return v || 0; })); if (!(mx > 0)) return ''; return '<div class="cmp-mrow"><span>' + label + '</span><div class="cmp-mb">' + arr.map(function (v, j) { return '<div' + cs(j) + '><div class="cmp-bar"><i style="width:' + (v ? Math.max(3, Math.round(v * 100 / mx)) : 0) + '%"></i></div><b style="color:' + COLS[j] + '">' + (v == null ? '–' : fmt(v, j)) + '</b></div>'; }).join('') + '</div></div>'; };
    var bud = H.scBudget(d), buy = info.filter(function (o) { return !o.p.mine && o.p.value > 0 && bud != null; });
    var monC = '<div class="card cmp-card cmp-money"><h3>💷 돈과 시간</h3><div class="cmp-mg">'
      + mrow('몸값', info.map(function (o) { return o.p.value || null; }), function (v, j) { return esc(H.scMoneyText(info[j].p)); })
      + mrow('주급', info.map(function (o) { var t = H.scWageText(o.p); return t && t !== '–' ? o.p.wage || null : null; }), function (v, j) { return esc(H.scWageText(info[j].p)); })
      + mrow('계약 남음', info.map(function (o) { return o.p.months != null ? Math.max(0, o.p.months) : null; }), function (v, j) { return info[j].p.months < 0 ? Y.scContract(info[j].p) : v >= 12 ? Math.floor(v / 12) + '년 ' + (v % 12 ? v % 12 + '개월' : '') : v + '개월'; })
      + (info.some(function (o) { return o.p.age; }) ? '<div class="cmp-mrow"><span>3년 뒤 나이</span><div class="cmp-mb">' + info.map(function (o, j) { var a = o.p.age ? o.p.age + 3 : null; return '<div' + cs(j) + '><b style="color:' + COLS[j] + '">' + (a ? a + '세 · ' + (a <= 24 ? '크는 중' : a <= 29 ? '한창' : a <= 32 ? '꺾이기 시작' : '내리막') : '–') + '</b></div>'; }).join('') + '</div></div>' : '')
      + '</div>' + (buy.length ? '<p class="cmp-note">이적 예산 기준: ' + buy.map(function (o) { return nm(o) + (o.p.value <= bud ? ' 살 수 있어요' : ' 예산 넘어요'); }).join(' · ') + ' (FM 몸값 가운데 값)</p>' : '')
      + '</div>';
    // ── 능력치 차이 큰 것부터
    var withA = info.filter(function (o) { return o.p.attrs; }), attrC = '';
    if (withA.length >= 2) {
      var diff = differences(withA, cats), keys = diff.keys, top = diff.top;
      var cnt = withA.map(function () { return 0; }), same = 0;
      keys.forEach(function (k) { var v = withA.map(function (o) { return o.p.attrs[k]; }), b = lead(v); if (b == null) same++; else v.forEach(function (x, j) { if (x === b) cnt[j]++; }); });
      var cj = function (o) { return COLS[info.indexOf(o)]; };
      var rows = withA.length === 2 ? top.map(function (x) { var b = lead(x.v); return '<div class="cmp-bf"><span class="v' + (x.v[0] === b ? ' w' : '') + '">' + x.v[0] + '</span><div class="cmp-bar l" style="--c:' + cj(withA[0]) + '"><i style="width:' + x.v[0] * 5 + '%"></i></div><span class="k">' + esc(H.scAttrKo(x.k)) + '</span><div class="cmp-bar r" style="--c:' + cj(withA[1]) + '"><i style="width:' + x.v[1] * 5 + '%"></i></div><span class="v' + (x.v[1] === b ? ' w' : '') + '">' + x.v[1] + '</span></div>'; }).join('')
        : '<table class="cmp-tb"><tr><th></th>' + withA.map(function (o) { return '<th style="color:' + cj(o) + '">' + esc(H.lastName(o.p.name)) + '</th>'; }).join('') + '</tr>' + top.map(function (x) { var b = lead(x.v); return '<tr><td>' + esc(H.scAttrKo(x.k)) + '</td>' + x.v.map(function (v) { return '<td class="' + (v === b ? 'w' : '') + '">' + v + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
      var known = withA.map(function (o) { return o.p; });
      var full = '<div class="cmp-full" style="--n:' + withA.length + '">' + cats.map(function (c) { var fields = compareRows(known, c[1], H); if (!fields.length) return '';
        return '<h5>' + c[0] + '</h5>' + fields.map(function (row) { return '<div class="cmp-fr"><span>' + esc(row.label) + '</span>' + row.cells.map(function (cell, j) { return '<b class="' + (cell.best ? 'w' : '') + '" style="color:' + (cell.best ? '' : cj(withA[j])) + '">' + esc(cell.text) + '</b>'; }).join('') + '</div>'; }).join(''); }).join('') + '</div>';
      var avgs = cats.filter(function (c) { return withA.some(function (o) { return avgOf(o.p, c[1]) != null; }); }).map(function (c) { return '<div>' + c[0] + ' ' + withA.map(function (o) { var a = avgOf(o.p, c[1]); return '<b style="color:' + cj(o) + '">' + (a == null ? '–' : a) + '</b>'; }).join(' · ') + '</div>'; }).join('');
      attrC = '<div class="card cmp-card"><h3>📊 능력치 · 차이 큰 것부터<small>FM이 보여 주는 능력치만 · 숨은 능력치는 안 봐요</small></h3>'
        + '<div class="cmp-cnt" style="--n:' + (withA.length + 1) + '">' + withA.map(function (o, j) { return '<div><b style="color:' + cj(o) + '">' + cnt[j] + '개</b>' + esc(H.lastName(o.p.name)) + '가 가장 높음</div>'; }).join('') + '<div><b>' + same + '개</b>같음</div></div>'
        + (top.length ? rows : '<p class="cmp-note">능력치 차이가 거의 없어요 (모두 1 이하).</p>')
        + '<details><summary>▸ 전체 ' + keys.length + '개 보기 (FM처럼 ' + cats.length + '묶음)' + (withA.some(function (o) { return o.p.attrR; }) ? ' · 범위로 보이는 값은 스카우트 추정' : '') + '</summary>' + full + '</details>'
        + '<div class="cmp-avg"><div class="cmp-avgh">묶음 평균</div>' + avgs + '</div></div>';
    } else attrC = '<div class="card cmp-card"><h3>📊 능력치</h3><p class="cmp-note">능력치를 본 선수가 ' + (withA.length ? '한 명뿐' : '없') + '이에요. 다른 팀 선수는 FM과 똑같이 스카우트를 보낸 뒤에 보여요.</p></div>';
    // ── 이번 시즌 기록 (somebody must have the number)
    var ST = [['경기 (선발)', function (p) { return p.raw.apps != null ? p.raw.apps : null; }, function (v, p) { return v + (p.raw.starts != null ? ' (' + p.raw.starts + ')' : ''); }], ['출전 시간', function (p) { return p.minutes || null; }, function (v) { return H.num(v) + '분'; }],
      ['평점', function (p) { return p.rating; }, function (v) { return H.num(v, 2); }], ['골 · 도움', function (p) { return p.minutes ? (p.raw.goals || 0) + (p.raw.assists || 0) : null; }, function (v, p) { return (p.raw.goals || 0) + ' · ' + (p.raw.assists || 0); }],
      ['90분당 골', function (p) { return p.g90; }, function (v) { return H.num(v, 2); }], ['90분당 도움', function (p) { return p.a90; }, function (v) { return H.num(v, 2); }], ['90분당 xG', function (p) { return p.xgp90; }, function (v) { return H.num(v, 2); }],
      ['키 패스/90', function (p) { return p.kp90; }, function (v) { return H.num(v, 2); }], ['전진 패스/90', function (p) { return p.prog90; }, function (v) { return H.num(v, 1); }], ['가로채기/90', function (p) { return p.int90; }, function (v) { return H.num(v, 2); }],
      ['태클 성공률', function (p) { return p.tkp; }, function (v) { return Math.round(v) + '%'; }], ['공중볼 성공률', function (p) { return p.aer; }, function (v) { return Math.round(v) + '%'; }], ['경합 승리/90', function (p) { return p.pwon90; }, function (v) { return H.num(v, 2); }], ['선방률', function (p) { return p.svp; }, function (v) { return Math.round(v) + '%'; }]];
    var played = info.filter(function (o) { return o.p.minutes > 0; });
    var stRows = ST.map(function (r) { var v = info.map(function (o) { var x = null; try { x = r[1](o.p); } catch (e) { } return x == null || isNaN(x) ? null : x; }); if (v.every(function (x) { return x == null; })) return ''; var b = lead(v);
      return '<tr><td>' + r[0] + '</td>' + v.map(function (x, j) { return '<td class="' + (x == null ? 'na' : x === b ? 'w' : '') + '">' + (x == null ? '–' : r[2](x, info[j].p)) + '</td>'; }).join('') + '</tr>'; }).join('');
    var statC = '<div class="card cmp-card"><h3>📈 이번 시즌 기록<small>FM이 보여 주는 시즌 숫자 · 90분당은 300분 넘게 뛴 선수만</small></h3>'
      + (zero.length ? '<div class="cmp-none">' + zero.map(nm).join(' · ') + '는 이번 시즌 1군 기록이 없어요 (0분).</div>' : '')
      + (played.length ? '<table class="cmp-tb"><tr><th></th>' + info.map(function (o, j) { return '<th style="color:' + COLS[j] + '">' + esc(H.lastName(o.p.name)) + '</th>'; }).join('') + '</tr>' + stRows + '</table>' : '') + '</div>';
    // ── 더 볼 것 (추가 정보: 리그 수준 · 컨디션 · 사기 · 추세 · 보고 · 딱지)
    var more = info.map(function (o, j) { var p = o.p, r = p.raw || {}, li = [];
      if (p.lg || r.division) li.push('<li>리그: ' + esc(p.lg || r.division) + (p.lvl != null ? ' · 우리 리그 대비 수준 ' + Math.round(p.lvl * 100) + '%' : '') + '</li>');
      if (r.cond != null || r.sharp != null) li.push('<li>컨디션 ' + (r.cond != null ? r.cond + '%' : '–') + ' · 경기 감각 ' + (r.sharp != null ? r.sharp + '%' : '–') + '</li>');
      if (p.mine && p.months < 0) li.push('<li class="m">계약 끝남 · FM에서 현재 계약을 확인하세요</li>');
      else if (p.mine && p.months != null && p.months <= 12) li.push('<li class="m">계약 ' + p.months + '개월 남음 · 재계약을 챙기세요</li>');
      if (r.morale) { var ml = H.moraleLevel ? H.moraleLevel(r.morale) : null; li.push('<li>사기: ' + esc(ml != null ? ['아주 나쁨', '나쁨', '보통', '좋음', '좋음', '아주 좋음'][ml] : r.morale) + '</li>'); }
      if (o.ev.trend != null && Math.abs(o.ev.trend) >= 0.2) li.push('<li>' + (o.ev.trend > 0 ? '최근 능력치 ▲ 오르는 중' : '최근 능력치 ▼ 내려가는 중') + '</li>');
      if (r.poss) li.push('<li>포지션: ' + esc(r.poss) + (r.poss2 ? ' · 가능: ' + esc(r.poss2) : '') + '</li>');
      if (r.homeGrown) li.push('<li>홈그로운: ' + esc(r.homeGrown) + '</li>');
      if (r.scoutBest) li.push('<li>스카우트 장점: ' + esc(r.scoutBest) + '</li>');
      if (r.scoutWorst) li.push('<li class="m">스카우트 단점: ' + esc(r.scoutWorst) + '</li>');
      (o.ev.flags || []).filter(function (f) { return !(p.mine && /contract/.test(f[0])); }).slice(0, 3).forEach(function (f) { li.push('<li' + (/old|misfit|contract|blind/.test(f[0]) ? ' class="m"' : '') + '>' + esc(f[1]) + (f[2] ? ' · ' + esc(f[2]) : '') + '</li>'); });
      if (r.injured || r.inj) li.push('<li class="m">부상 중' + (typeof r.inj === 'string' ? ' · ' + esc(r.inj) : '') + '</li>');
      if (r.loanedIn) li.push('<li>임대로 온 선수' + (r.loanFrom ? ' (' + esc(r.loanFrom) + ')' : '') + '</li>');
      if (p.moved) li.push('<li class="m">최근 ' + esc(p.moved.from) + '에서 이적</li>');
      var B = (H.scStore(d).board || {})[p.key]; if (B) li.push('<li>내 영입 보드: ' + esc(H.stageKo(B.st)) + '</li>');
      return '<div' + cs(j) + '><h4>' + esc(H.lastName(p.name)) + '</h4>' + (li.length ? '<ul>' + li.slice(0, 9).join('') + '</ul>' : '<p class="cmp-note">더 보여 줄 정보가 없어요.</p>') + '</div>'; }).join('');
    var moreC = '<div class="card cmp-card"><h3>🔎 더 볼 것<small>리그 수준 · 컨디션 · 사기 · 추세 · 스카우트 보고 · 딱지</small></h3><div class="cmp-more" style="--n:' + Math.min(n, 2) + '">' + more + '</div></div>';
    return head + heroHtml + '<div class="cmp-say">' + say + '</div><div class="cmp-g3">' + radarC + tacC + monC + '</div><div class="cmp-g2">' + attrC + '<div>' + statC + moreC + '</div></div>';
    function cleanN(s) { return H.cleanName ? H.cleanName(s || '') : String(s || ''); }
  }

  // search results (drawn without redrawing the room, so typing keeps focus)
  function search(d, M, H, q) {
    q = String(q || '').trim().toLowerCase(); if (q.length < 2) return ''; load(d, H);
    var have = {}; (H.state.scCmp || []).forEach(function (k) { have[k] = 1; });
    var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }, qq = norm(q);
    var hits = M.all.filter(function (x) { return !have[x.key] && norm(x.name).indexOf(qq) >= 0 && (x.raw.id != null || candidates(M, H, x.key).length === 1); }).sort(function (a, b) { return (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || (b.attrs ? 1 : 0) - (a.attrs ? 1 : 0) || (norm(a.name).indexOf(qq) - norm(b.name).indexOf(qq)); }).slice(0, 8);
    if (!hits.length) return '<p>“' + H.esc(q) + '” — 야고비가 아는 선수 중엔 없어요. FM에서 영입 명단에 넣거나 🌍 전체 선수 훑기를 하면 여기서 찾을 수 있어요.</p>';
    return hits.map(function (x, i) { return '<button type="button" data-cmppick="' + H.esc(x.key) + '"' + (i === 0 ? ' class="on"' : '') + '><span><b>' + H.esc(x.name) + '</b> <small>' + H.scSub(x) + '</small></span><small>' + H.esc(srcTxt(x)) + (x.attrs ? '' : ' · 능력치 모름') + '</small></button>'; }).join('');
  }

  function compareTab(d, M, H) {
    var content = tab(d, M, H);
    return pendingHtml(M, H) + content;
  }
  function addCandidate(d, H, key, M, removeKey) {
    // The comparison search can include a different player with the same name as a squad member.
    var model = H.state.cmpM;
    return add(d, H, key, model && M === model.base ? model.value : M, removeKey);
  }
  Y.mods.cmp = { candidates: candidates, tab: compareTab, add: addCandidate, search: search, setPicks: setPicks, picks: picksOf,
    rows: compareRows, lead: lead, slotKeys: slotKeys };
})();
