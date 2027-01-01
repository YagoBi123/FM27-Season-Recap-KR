/* Yagobi — 🏅 전술 점수 · 순위 · 바꿀 지침 (tsc-v1, jacob 12-11 "지금 내가 쓰는 전술 점수 매겨주고 순위 남기고 추천하는 바꾸는 지침들 보이게";
   순위 = 저장한 전술 이름 기준 "포지션은 같아도 저장한 전술마다 세부내용 다를수있으니까").
   Lives inside 🧠 전술 연구실's '📊 써 본 전술 성적' card (no new screen). Names come from the tactics the manager saved with FM's own
   저장 (문서\Sports Interactive\Football Manager 27\tactics\*.fmf — names and save times only, the files are never opened).
   Score = our real match records (results · xG) + 준비 점검 (the lab plan's 예상↔실제 shape and 지침 상충 / FMAX test trends) —
   NOT an engine simulation. Nothing is sent to FM: the TOP 3 changes are done by hand in FM's tactics screen.
   Lazy: loaded by mod-tactic when the card opens. */
(function () {
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, MIN = 6;
  var F = { list: null, at: 0, busy: 0, why: '' };
  var EFF = { '수비 전환': '역습 실점 ↓', '공격 전환': '뺏긴 뒤 빈틈 ↓', '템포': '슈팅까지 빨라짐', '공격 폭': '가운데 숫자 ↑', '중거리 슛': '낮은 xG 슛 ↓', '압박 기준선': '앞에서 뺏는 공 ↑', '수비 라인': '뒷공간 실점 ↓', '태클': '뺏는 공 ↑ · 카드 주의', '크로스 막기': '가운데 슈팅 허용 ↓' };
  var GRP = { ip: '공 있을 때', tr: '전환', oop: '공 없을 때' };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? '+' : '') + (Math.round(v * 10) / 10).toFixed(1); }

  // ── the saved tactic files (DLL: /api/tactics/files), refreshed at most once a minute ──
  function files(cb) {
    if (F.list && Date.now() - F.at < 60000) return F.list;
    if (F.busy) return F.list; F.busy = 1;
    try {
      fetch('/api/tactics/files', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        F.busy = 0; F.at = Date.now(); F.list = (j && j.files) || []; F.why = j && !j.ok ? (j.why || 'x') : ''; if (cb) cb();
      }).catch(function () { F.busy = 0; F.at = Date.now(); F.list = F.list || []; F.why = 'x'; if (cb) cb(); });
    } catch (e) { F.busy = 0; F.list = F.list || []; F.why = 'x'; }
    return F.list;
  }

  // ── numbers per saved name ──
  function rowsOf(A, d, s) {
    var L = A.matchList(d), by = Object.create(null), ch = 0; s.games = s.games || {};
    if (s.use && (s.use.src!=='current' || A.current?.(d)?.name===s.use.name)) L.forEach(function (g) { if (!s.games[g.id] && g.date >= s.use.from) { s.games[g.id] = s.use.name; ch = 1; } });   // matches from the day it was picked
    if (ch) A.save(d, s);
    L.forEach(function (g) {
      var n = s.games[g.id]; if (!n) return;
      var o = by[n] = by[n] || { n: n, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, xf: 0, xa: 0, xn: 0, last: [], from: g.date, to: g.date };
      o.p++; o.gf += g.gf; o.ga += g.ga; if (g.gf > g.ga) o.w++; else if (g.gf < g.ga) o.l++; else o.d++;
      if (g.xf != null && g.xa != null) { o.xf += g.xf; o.xa += g.xa; o.xn++; }
      o.last.push(g.gf > g.ga ? 'W' : g.gf < g.ga ? 'L' : 'D'); if (g.date < o.from) o.from = g.date; if (g.date > o.to) o.to = g.date;
    });
    var R = Object.keys(by).map(function (k) { return score(by[k], s); });
    R.sort(function (a, b) { return (b.p >= MIN) - (a.p >= MIN) || b.sc - a.sc || b.p - a.p; });
    var k = 0; R.forEach(function (x) { x.rk = x.p >= MIN ? ++k : 0; });
    return { R: R, L: L };
  }
  // 결과 45 (경기당 승점, 2.5 = 만점) + 내용 30 (경기당 xG 차이, 없으면 득실; −1 → 0, +1 → 만점) + 준비 25 (저장된 점검이 있을 때만; 없으면 75점 만점을 100으로)
  function score(o, s) {
    o.ppg = o.p ? (o.w * 3 + o.d) / o.p : 0;
    var useX = o.xn >= Math.max(3, Math.ceil(o.p / 2));
    o.dif = useX ? (o.xf - o.xa) / o.xn : o.p ? (o.gf - o.ga) / o.p : 0; o.useX = useX;
    o.res = 45 * clamp(o.ppg / 2.5, 0, 1); o.con = 30 * clamp((o.dif + 1) / 2, 0, 1);
    var pr = s.prep && s.prep[o.n]; o.prep = pr ? pr.v : null;
    o.sc = Math.round(o.prep != null ? o.res + o.con + o.prep : (o.res + o.con) / 75 * 100);
    return o;
  }
  // 준비 점검 (연구실 계획과 연결된 전술만): 예상↔실제 모양 10 + 지침 건강 15 (서로 부딪히는 지침 −5, 테스트 경향과 다른 줄 −2)
  function prepOf(A, d, t) {
    var ti; try { ti = A.tiOf(t, A.evaluate(d, t)); } catch (e) { ti = t.ti; }
    var cl = []; try { cl = A.tiClash(t, ti) || []; } catch (e) { }
    var md = metaRows(A, ti), vs = null;
    try { var ex = A.expShape(d), F2 = d.stats && d.stats.shapes, top = F2 && (F2.ip || []).slice().sort(function (a, b) { return (b.min || 0) - (a.min || 0); })[0];
      if (ex && top && top.f) { var dg = function (x) { var m = String(x || '').match(/\d(?:\s*-\s*\d){2,4}/); return m ? m[0].replace(/\s/g, '') : ''; }, a = dg(ex.att), b = dg(top.f);
        vs = a && b ? (a === b ? 'ok' : a.split('-').pop() === b.split('-').pop() ? 'near' : 'no') : null; vs = vs && { k: vs, exp: ex.att, act: top.f }; } } catch (e) { }
    var plan = vs ? (vs.k === 'ok' ? 10 : vs.k === 'near' ? 6 : 2) : 5, health = Math.max(0, 15 - 5 * cl.length - 2 * md.length);
    return { v: plan + health, plan: plan, health: health, vs: vs, cl: cl, md: md, ti: ti };
  }
  function metaRows(A, ti) {
    var out = []; (A.META_WANT || []).forEach(function (m) { var row = ((ti && ti[m[0]]) || []).filter(function (x) { return x[0] === m[1]; })[0], v = row ? row[1] : '없음'; if (!m[2].test(v)) out.push({ g: m[0], k: m[1], v: v, want: m[3] }); });
    return out;
  }
  // TOP 3: 서로 부딪히는 지침 먼저, 그다음 테스트 경향과 다른 줄 (실점이 많은 팀은 공 없을 때 · 전환 줄부터)
  function recsOf(P, cur) {
    var out = [];
    P.cl.forEach(function (c) { out.push({ w: c.fm, h: c.h, why: c.p, eff: '부딪힘 없애기', src: '지침 상충 규칙' }); });
    var defFirst = cur && cur.dif < 0.3, md = P.md.slice().sort(function (a, b) { var da = a.g === 'ip' ? 1 : 0, db = b.g === 'ip' ? 1 : 0; return defFirst ? da - db : db - da; });
    md.forEach(function (m) { out.push({ w: GRP[m.g] + ' › ' + m.k, from: m.v, to: m.want, eff: EFF[m.k] || '', src: 'FMAX 테스트 상위 경향' }); });
    return out.slice(0, 3);
  }
  function changes(s, d) {
    // The notebook follows a manager across clubs. An untagged entry on
    // the day of a move may belong to either club. Keep it in storage.
    const today = String(d.gameDate || '').slice(0,10);
    const marks = new Map();
    for (const c of Array.isArray(s.chg) ? s.chg : []) {
      const day = String(c?.d || '').slice(0,10);
      if (!/^\d{4}-\d\d-\d\d$/.test(day) || day > today || !Number.isFinite(Date.parse(day)) ||
          new Date(day).toISOString().slice(0,10) !== day) continue;
      if (c.club ? c.club !== d.club : d.clubJoined && day <= String(d.clubJoined).slice(0,10)) continue;
      if (d.season && ((c.season && c.season !== d.season) || (Y.seasonOfDate?.(day) || d.season) !== d.season)) continue;
      const label = [c.w,c.to].filter(Boolean).join(' · ') || c.txt || c.name || '';
      const key = day + '|' + label;
      marks.set(key, { key, day, text:day.slice(5).replace('-', '.') + ' · ' + (label || '직접 표시한 전술 변경'), txt:c.txt });
    }
    return Array.from(marks.values()).reverse().sort((a,b) => b.day.localeCompare(a.day));
  }

  function compareLink(marks) {
    if (!marks.length) return '';
    const item = marks[0];
    const choice = marks.length === 1 ? '<span>' + esc(item.text) + '</span>' :
      '<select data-tscmark aria-label="비교할 전술 변경">' + marks.map(m =>
        '<option value="' + esc(m.key) + '">' + esc(m.text) + '</option>').join('') + '</select>';
    return '<div class="tsc-compare">' + choice + '<button type="button" class="linkbtn" data-tsccompare value="' +
      esc(item.key) + '">결정의 전과 후에서 비교해요 →</button></div>';
  }

  // Use the saved calendar day AND instruction. Two changes can share a
  // date, and a write in the other window can reorder the notebook.
  function compareMark(button,d) {
    const wanted = button.parentElement.querySelector('[data-tscmark]')?.value || button.value;
    const here = () => {
      const now = Y.state.data;
      return Y.state.view === 'tactic' && now && now.career === d.career && now.club === d.club &&
        now.season === d.season && now.clubJoined === d.clubJoined && !Y.state.noClub;
    };
    Y.loadDecide(m => {
      if (!here()) return;
      const now = Y.state.data;
      const mark = m.read(now).events.find(e => e.kind === 'tactic' && e.date + '|' + e.mark === wanted);
      if (mark) m.open(now.season,mark.id);
      else Y.toast('전술 변경', '이 표시를 찾을 수 없어요. 전술 성적을 다시 열어 주세요.');
    }, () => { if (here()) Y.toast('전술 변경', '기록을 불러오지 못했어요. 다시 눌러 주세요.'); });
  }

  function chalkboard(d, t, fm) {
    function pitch(raw, label, men) {
      const shape=Y.fmDigits(raw)||men&&Y.fmShape(men)||'';
      if (!shape) return '';
      const rows=shape.split('-').map(Number);
      if (rows.some(n=>!n || n>6) || rows.reduce((a,b)=>a+b)!==10) return '';
      let dots='<circle cx="75" cy="117" r="5" fill="#ffe198"/>';
      if (men && Y.fmShape(men)) { const L=Y.xiLayout(men,x=>x).filter(r=>r.line); dots+=L.map((r,i)=>r.map(q=>'<circle cx="'+Math.round(q.x*1.5)+'" cy="'+Math.round(16+i*78/(L.length-1)+(q.deep?6:0))+'" r="5"/>').join('')).join(''); }   // form-one-v1: FM's own places
      else rows.forEach((n,i)=>{
        const y=Math.round(94-i*78/(rows.length-1));
        for(let k=1;k<=n;k++) dots+='<circle cx="'+Math.round(150*k/(n+1))+'" cy="'+y+'" r="5"/>';
      });
      return '<figure><figcaption>'+label+' · '+shape+'</figcaption><svg aria-hidden="true" viewBox="0 0 150 130" fill="#f5fbff"><rect width="150" height="130" rx="5" fill="#215849"/><g stroke="#ffffff70" fill="none"><path d="M5 5h140v120H5zM5 65h140M45 5v18h60V5M45 125v-18h60v18"/><circle cx="75" cy="65" r="15"/></g>'+dots+'</svg></figure>';
    }
    const h=(fm && (pitch(fm.ip,'공격 시',Y.fmPlaces('ipPos')) + pitch(fm.oop,'수비 시',Y.fmPlaces('oopPos')))) || pitch(window.YG.formNow(d),'우리 팀') || pitch(t?.form,'연구실 계획');
    return h ? '<div class="tsc-board">'+h+'</div>' : '';
  }
  function html(A, d, s, t) {
    var fm = A.current?.(d), list = fm ? [] : files(function () { A.redraw(); }) || [], R0 = rowsOf(A, d, s), R = R0.R, use = !fm && s.use?.src==='current' ? null : s.use;
    var curName = use && use.name, cur = R.filter(function (x) { return x.n === curName; })[0] || null;
    var linked = use && use.lab && t && use.lab === t.name, P = null;
    if (linked) { try { P = prepOf(A, d, t); s.prep = s.prep || {}; var old = s.prep[curName]; if (!old || old.v !== P.v) { s.prep[curName] = { v: P.v, at: String(d.gameDate || '').slice(0, 10) }; A.save(d, s); } if (cur) score(cur, s); } catch (e) { Y.diag && Y.diag('tacscore.prep', e); } }
    if (cur) { R.sort(function (a, b) { return (b.p >= MIN) - (a.p >= MIN) || b.sc - a.sc || b.p - a.p; }); var k = 0; R.forEach(function (x) { x.rk = x.p >= MIN ? ++k : 0; }); }
    // 지금 FM에 건 전술 (저장 이름) 고르기 + 새로 저장한 파일 알림
    var newest = list[0], nT = newest ? Date.parse(newest.t) : NaN, askNew = newest && (!use || use.name !== newest.n && (use.src !== 'fmf' || !use.pk || (!isNaN(nT) && nT > use.pk)));   // a file saved after the last pick
    var opts = list.map(function (f) { return '<option value="' + esc(f.n) + '"' + (f.n === curName ? ' selected' : '') + '>' + esc(f.n) + '</option>'; }).join('');
    if (curName && !list.some(function (f) { return f.n === curName; })) opts = '<option value="' + esc(curName) + '" selected>' + esc(curName) + ' (연구실 이름)</option>' + opts;
    var unassigned = R0.L.filter(function (g) { return !(s.games || {})[g.id]; }).length;
    var pick = '<div class="tsc-pick"><span>지금 FM에 건 전술</span>' + (fm ? '<b>'+esc(fm.name)+'</b> · FM 자동 확인' : list.length || curName ? '<select data-tscuse="1"><option value="">고르기…</option>' + opts + '</select>' : '<em>' + (F.list == null ? '저장한 전술을 읽는 중…' : F.why === 'nofolder' ? 'FM tactics 폴더가 비어 있어요 · FM 전술 화면에서 저장하면 여기 이름이 나와요' : '저장한 전술 이름을 못 읽었어요') + '</em>')
      + (askNew && newest ? '<button type="button" class="ghost sm" data-tscnew="' + esc(newest.n) + '">🆕 새로 저장한 <b>' + esc(newest.n) + '</b> 쓰나요? 네, 지금부터</button>' : '')
      + (curName && unassigned ? '<button type="button" class="ghost sm" data-tscfill="1">이름 없는 이번 시즌 경기 ' + unassigned + '개도 이 전술로</button>' : '') + '</div>'
      + (fm ? '<p class="tsc-hint">확인한 날부터 이 이름으로 기록해요. 이미 분류한 경기는 그대로 유지해요.</p>' : '<p class="tsc-hint">경기 기록은 고른 날부터 그 이름으로 쌓여요 · 같은 포메이션이라도 저장 이름이 다르면 다른 줄 · 이름과 저장 시각만 읽고 파일은 열지 않아요</p>');
    // 큰 점수
    var big = '';
    if (cur) {
      var bar = function (lab, v, max, why, cls) { return '<div class="tsc-bar"><span>' + lab + ' ' + max + '</span><i><u class="' + (cls || '') + '" style="width:' + Math.round(clamp(v / max, 0.03, 1) * 100) + '%"></u></i><b>' + Math.round(v) + '</b><small>' + why + '</small></div>'; };
      big = '<div class="tsc-big"><div class="tsc-sc">' + cur.sc + '<small>/100</small></div><div><b class="tsc-nm">' + esc(cur.n) + '</b><p>' + cur.p + '경기 · 경기당 승점 ' + r2(cur.ppg) + ' · ' + (cur.rk ? '내가 쓴 전술 중 <b>' + cur.rk + '위</b>' : '맛보기 (' + MIN + '경기부터 순위)') + (d.formation ? ' · FM 포메이션 ' + esc(Y.formNow(d)) : '') + '</p></div></div>'
        + bar('결과', cur.res, 45, '경기당 승점 ' + r2(cur.ppg) + ' (2.5 = 만점)')
        + bar('경기 내용', cur.con, 30, (cur.useX ? '경기당 xG 차이 ' : '경기당 득실 ') + sgn(cur.dif))
        + (P ? bar('준비 점검', P.v, 25, (P.vs ? '예상 ' + esc(P.vs.exp) + ' ↔ 실제 ' + esc(P.vs.act) + (P.vs.k === 'ok' ? ' ✓' : P.vs.k === 'near' ? ' ≈' : ' ✗') : '실제 모양 기록 전') + ' · 부딪히는 지침 ' + P.cl.length + ' · 테스트 경향과 다른 줄 ' + P.md.length, P.v < 15 ? 'w' : '')
          : '<p class="tsc-link">준비 점검(예상↔실제 모양 · 지침 건강)은 연구실 계획과 연결하면 더해져요 · <button type="button" class="te-link" data-tsclink="1">지금 연구실 계획 "' + esc(t ? t.name : '') + '" = 이 전술</button></p>')
        + '<p class="tsc-hint">ⓘ FM 엔진을 돌린 점수가 아니라 우리 경기 기록 + 지침 규칙으로 매긴 점수예요. ' + MIN + '경기 미만은 운 영향이 커서 맛보기로 따로 둬요.</p>';
    } else if (curName) big = '<p class="tsc-hint">' + esc(curName) + ' · 아직 끝난 경기가 없어요. 경기가 끝나면 점수가 나와요.</p>';
    // 순위표
    var tab = R.length ? '<table class="tl-tab sm tsc-tab"><thead><tr><th>#</th><th>저장한 전술 이름</th><th>기간</th><th>경기</th><th>승-무-패</th><th>승점/경기</th><th>xG차/경기</th><th>최근</th><th>점수</th></tr></thead><tbody>'
      + R.map(function (x) { return '<tr class="' + (x.n === curName ? 'cur' : '') + '"><td class="rk">' + (x.rk || '–') + '</td><td><b>' + esc(x.n) + '</b>' + (x.n === curName ? ' <em class="tl-xi">지금</em>' : '') + (x.rk ? '' : ' <small>맛보기</small>') + '</td><td><small>' + esc(x.from.slice(5).replace('-', '.')) + '~' + esc(x.to.slice(5).replace('-', '.')) + '</small></td><td>' + x.p + '</td><td>' + x.w + '-' + x.d + '-' + x.l + '</td><td>' + r2(x.ppg) + '</td><td>' + (x.xn ? sgn((x.xf - x.xa) / x.xn) : '–') + '</td><td class="tsc-f">' + x.last.slice(-5).map(function (r) { return '<i class="' + r + '">' + (r === 'W' ? '승' : r === 'D' ? '무' : '패') + '</i>'; }).join('') + '</td><td><b>' + (x.rk ? x.sc : '–') + '</b>' + (x.prep == null && x.rk ? '<small title="준비 점검 없이 기록만">기록</small>' : '') + '</td></tr>'; }).join('') + '</tbody></table>'
      : curName ? '' : '<p class="tsc-hint">위에서 지금 FM에 건 전술을 고르면 그날부터 경기가 이름별로 쌓여요.</p>';
    // TOP 3 + 변경 표시
    var Pl = P; if (!Pl && t) { try { Pl = prepOf(A, d, t); } catch (e) { Pl = null; } }
    var recs = Pl ? recsOf(Pl, cur) : [], chg = changes(s,d);
    var rec = '<div class="tsc-recs"><h5>바꿔 볼 지침 TOP 3 <small>FM 전술 화면에서 직접 · ' + (linked ? esc(curName) : '연구실 계획 "' + esc(t ? t.name : '') + '"') + ' 기준</small></h5>'
      + (recs.length ? recs.map(function (r, i) { var done = chg.some(function (c) { return c.txt === (r.w + (r.to || r.h)); }); return '<div class="tsc-rec"><b class="no">' + (i + 1) + '</b><div><small>' + esc(r.w) + '</small><p class="chg">' + (r.from ? '<s>' + esc(r.from) + '</s> → <b>' + esc(r.to) + '</b>' : '<b>' + esc(r.h) + '</b>') + '</p>' + (r.why ? '<p class="why">' + esc(r.why) + '</p>' : '') + (r.eff ? '<span class="eff">예상: ' + esc(r.eff) + '</span>' : '') + '<span class="src">근거: ' + esc(r.src) + '</span>' + (done ? '<span class="eff">✓ 바꿨어요</span>' : '<button type="button" class="ghost sm" data-tscdone="' + esc(r.w + '\u0001' + (r.to || r.h)) + '">✓ FM에서 바꿨어요</button>') + '</div></div>'; }).join('')
        + '<p class="tsc-hint">한 번에 하나씩 바꾸길 권해요. 예상 효과는 테스트 경향이라 우리 팀에선 다를 수 있어요.</p>'
        : '<p class="tsc-ok">✓ 부딪히는 지침도, 테스트 경향과 크게 다른 줄도 없어요</p>') + '</div>';
    book(d, R, cur);
    return '<div class="tsc">' + pick + '<div class="tsc-g"><div>' + big + rec + '</div><div class="tsc-tw">' + chalkboard(d,t,fm) + tab + compareLink(chg) + '</div></div></div>';
  }

  // 결산 한 줄용 요약을 DLL에 맡겨요 (바뀔 때만)
  function book(d, R, cur) {
    try {
      var best = R.filter(function (x) { return x.rk === 1; })[0] || null, ranked = R.filter(function (x) { return x.rk; }).length;
      var main = cur || best; if (!main || !d.club || !d.season) return;
      // A live read without careerRaw may already have been mapped to another save by app.js.
      if (d.version && !d.careerRaw) return;
      var raw = String(d.careerRaw || d.career || ''), suffix = '#' + d.club;
      if (raw.endsWith(suffix)) raw = raw.slice(0, -suffix.length);
      var parts = raw.split('|');
      if (parts.length !== 2 || parts.some(function (p) { return !p.trim() || p.trim() === '-'; })) return;
      var career = parts[0] + (d.careerGen || '') + '|' + parts[1];
      var b = { Career: career, Club: String(d.club), Season: String(d.season), Name: main.n, Games: main.p, Ppg: Math.round(main.ppg * 100) / 100, Score: main.rk ? main.sc : null, Best: best ? best.n : null, BestGames: best ? best.p : 0, BestPpg: best ? Math.round(best.ppg * 100) / 100 : null, BestScore: best ? best.sc : null, Count: ranked, At: String(d.gameDate || '').slice(0, 10) };
      var k = JSON.stringify(b); if (F.sent === k) return; F.sent = k;
      fetch('/api/tactics/book', { method: 'POST', body: k }).catch(function () { F.sent = ''; });
    } catch (e) { }
  }

  function click(A, e, d, s, t) {
    var b;
    if ((b = e.target.closest('[data-tsccompare]'))) { compareMark(b,d); return true; }
    if ((b = e.target.closest('[data-tscnew]'))) { setUse(A, d, s, b.getAttribute('data-tscnew')); return true; }
    if ((b = e.target.closest('[data-tscfill]'))) { var L = A.matchList(d), n = 0; s.games = s.games || {}; L.forEach(function (g) { if (!s.games[g.id] && s.use) { s.games[g.id] = s.use.name; n++; } }); A.save(d, s); Y.toast && Y.toast('📊', n + '경기를 ' + s.use.name + '로 채웠어요', '잘못 채웠으면 다른 이름을 골라 다시 채우면 돼요'); A.redraw(); return true; }
    if ((b = e.target.closest('[data-tsclink]'))) { if (s.use && t) { s.use.lab = t.name; A.save(d, s); A.redraw(); } return true; }
    if ((b = e.target.closest('[data-tscdone]'))) { var p = b.getAttribute('data-tscdone').split('\u0001'); s.chg = (s.chg || []).concat([{ d: String(d.gameDate || '').slice(0, 10), club: d.club, season: d.season, w: p[0], to: p[1], txt: p[0] + p[1], name: s.use && s.use.name }]).slice(-12); A.save(d, s); A.redraw(); return true; }
    return false;
  }
  function change(A, e, d, s) {
    var b = e.target.closest('[data-tscuse]'); if (!b) return false;
    if (b.value) setUse(A, d, s, b.value); return true;
  }
  function setUse(A, d, s, name) {
    var f = (F.list || []).filter(function (x) { return x.n === name; })[0], prev = s.use;
    s.use = { name: name, from: String(d.gameDate || '').slice(0, 10), src: 'fmf', at: f ? f.t : '', pk: Date.now(), lab: prev && prev.name === name ? prev.lab : null, form: d.formation || null, base: 0 };
    A.save(d, s); Y.toast && Y.toast('📊', name + ' · 오늘부터 이 이름으로 쌓여요', '이미 끝난 경기는 그대로예요'); A.redraw();
  }

  var CSS = '.tsc-pick{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0 2px;font-size:14px}.tsc-pick>span{font-weight:700}.tsc-pick select{max-width:280px;font-size:14px;padding:3px 6px}.tsc-pick em{font-style:normal;opacity:.8}'
    + '.tsc-hint{font-size:12px;opacity:.72;margin:4px 0 8px;line-height:1.5}.tsc-g{display:grid;grid-template-columns:minmax(0,38fr) minmax(0,62fr);gap:16px;align-items:start;margin-top:8px}.tsc-board{display:flex;justify-content:center;gap:16px;background:var(--soft);padding:10px;border-radius:8px;margin-bottom:10px}.tsc-board figure{margin:0;flex:1;max-width:374px}.tsc-board figcaption{font-weight:bold;text-align:center;margin-bottom:6px}.tsc-board svg{width:100%;display:block}.tsc-pick b{overflow-wrap:anywhere}@media(max-width:1500px){.tsc-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}@media(max-width:1050px){.tsc-g{grid-template-columns:1fr}}.tsc-tw{overflow-x:auto}'
    + '.tsc-big{display:flex;gap:14px;align-items:center;margin-bottom:6px}.tsc-big>div+div{min-width:0;overflow-wrap:anywhere}.tsc-sc{flex:none;white-space:nowrap;font-size:46px;font-weight:800;line-height:1;color:var(--acc,var(--uic9_12_1, #3d7bd9))}.tsc-sc small{font-size:15px;opacity:.6;font-weight:600}.tsc-nm{font-size:16px}.tsc-big p{margin:3px 0 0;font-size:13px;opacity:.85}'
    + '.tsc-bar{display:grid;grid-template-columns:100px 1fr 30px;gap:2px 8px;align-items:center;margin:5px 0;font-size:13px}.tsc-bar i{height:8px;border-radius:4px;background:var(--line,var(--uin13, #2a3442));overflow:hidden}.tsc-bar u{display:block;height:100%;background:var(--uic5_13_1, #3aa76d)}.tsc-bar u.w{background:var(--uic2_15_1, #e0a03a)}.tsc-bar b{text-align:right}.tsc-bar small{grid-column:2/4;font-size:12px;opacity:.72}'
    + '.tsc-link{font-size:13px;margin:6px 0}.tsc-tab td.rk{font-weight:800}.tsc-tab tr.cur td{background:rgba(var(--uic5_13_1r, 58, 167, 109), .10)}.tsc-tab small{opacity:.7;font-size:11px;margin-left:3px}.tsc-f i{display:inline-block;width:17px;height:17px;border-radius:3px;font-style:normal;font-size:11px;text-align:center;line-height:17px;margin-right:2px;color:#fff}.tsc-f i.W{background:var(--uic5_12_1, #2e9e5b)}.tsc-f i.D{background:var(--uin22, #6b7280)}.tsc-f i.L{background:var(--uic1_11_2, #c0392b)}'
    + '.tsc-recs h5{margin:4px 0 6px;font-size:14px}.tsc-recs h5 small small{font-weight:400;opacity:.7;font-size:12px;margin-left:4px}.tsc-rec{display:flex;gap:9px;border:1px solid var(--line,var(--uin13, #2a3442));border-radius:9px;padding:8px 11px;margin-bottom:7px}.tsc-rec .no{color:var(--acc,var(--uic9_12_1, #3d7bd9));font-size:16px}.tsc-rec small{opacity:.75;font-size:12px}.tsc-rec .chg{margin:2px 0 4px;font-size:14px}.tsc-rec .chg s{opacity:.6}.tsc-rec .why{margin:0 0 4px;font-size:12px;opacity:.85;line-height:1.45}'
    + '.tsc-rec .eff,.tsc-rec .src{display:inline-block;font-size:12px;border-radius:5px;padding:1px 7px;margin:0 5px 4px 0}.tsc-rec .eff{background:rgba(var(--uic5_13_1r, 58, 167, 109), .16)}.tsc-rec .src{background:var(--soft,rgba(var(--uin24r, 127, 127, 127), .12))}.tsc-rec button{margin-top:2px}.tsc-ok{font-size:13px}.tsc-recs{max-width:780px}.tsc-tab{max-width:980px}'
    + '.tsc-compare{display:flex;align-items:center;gap:5px 14px;flex-wrap:wrap;margin-top:10px;font-size:14px;line-height:1.55}.tsc-compare span{overflow-wrap:anywhere}.tsc-compare select{min-width:0;max-width:100%;font:inherit}.tsc-compare .linkbtn{font-size:14px;white-space:normal}';
  if (!document.getElementById('tsc-css')) { var st = document.createElement('style'); st.id = 'tsc-css'; st.textContent = CSS; document.head.appendChild(st); }

  Y.mods.tacscore = { html: html, click: click, change: change, files: files, _t: { score: score, recsOf: recsOf, metaRows: metaRows, rowsOf: rowsOf, MIN: MIN } };
})();
