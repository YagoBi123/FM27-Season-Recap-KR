/* 야고비 감독실 · 계산과 규칙만 (mod-office-core.js, office-v1)
 * 8.0 감독실 → 9.0 운영 방침 · 직원 업무 → 9.2 휴대폰 · 회의 · FM 조작 대조. DOM · 네트워크 · 저장소를 만지지 않는 순수 함수라 node 로 검사한다
 * (dev/office/core_test.cjs). 두 에디션이 같은 파일을 쓴다.
 * 약속:
 *  - 모르는 값은 null 이고 0 으로 바꾸지 않는다. 판단에 필요한 값이 없으면 {ok:false, reason} 으로 멈춘다.
 *  - 저장은 언제나 "기준 버전이 같을 때만" 새 객체를 돌려준다. 원래 객체는 고치지 않는다.
 *  - AI 나 소식 글은 여기로 명령을 넣을 수 없다. 사람이 누른 확인(explicit + requestId)만 초안을 만든다.
 *  - FM 에 보내는 일은 없다. 조작은 모드(FmControl.cs)가 혼자 판단한다. 여기의 control* 는 화면에 보여 줄 대조만 한다.
 */
(function (root, make) {
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.YGOffice = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ── 공통 ───────────────────────────────────────────────────────────────
  const FORMAT = 2;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const int = n => Number.isSafeInteger(n) && n >= 0;
  const str = v => typeof v === 'string' && v.trim().length > 0;
  const hold = (reason, extra) => Object.assign({ ok: false, reason }, extra || {});
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const M = n => ({ m: n });                     // 금액 칸: 화면이 게임 통화로 바꿔 그린다
  const uniqueIds = xs => Array.isArray(xs) && xs.every(x => x && str(x.id)) && new Set(xs.map(x => x.id)).size === xs.length;
  function dateOK(d) { return typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d; }
  function addDays(d, n) { return new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  // 같은 내용이면 같은 번호. 자료가 바뀌었는지 비교할 때만 쓴다(보안 용도 아님).
  function hash(v) {
    const t = typeof v === 'string' ? v : JSON.stringify(v); let h = 2166136261;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // 받침에 맞는 조사
  function jos(w, a, b) { const c = String(w || '').replace(/[^가-힣a-zA-Z0-9]+$/, '').slice(-1); const k = c.charCodeAt(0) - 0xac00; if (k >= 0 && k < 11172) return w + (k % 28 ? a : b); return w + (/[lmnr1036780LMNR]/.test(c) ? a : b); }

  function scopeKey(s) {
    const ids = [s && s.save, s && s.branch, s && s.club, s && s.season];
    return ids.every(str) ? JSON.stringify(ids) : null;
  }
  function policyKey(s) { const ids = [s && s.save, s && s.branch, s && s.club]; return ids.every(str) ? JSON.stringify(ids) : null; }

  const POS = { GK: '골키퍼', RB: '오른쪽 풀백', CB: '센터백', LB: '왼쪽 풀백', CDM: '수비형 미드', CM: '중앙 미드', CAM: '공격형 미드', RW: '오른쪽 윙', LW: '왼쪽 윙', ST: '스트라이커' };
  // 자기 자리가 비었을 때 대신 볼 수 있는 자리(가까운 순). 골키퍼는 대신이 없다.
  const NEAR = { GK: [], RB: ['CB', 'LB', 'RW'], CB: ['CDM', 'RB', 'LB'], LB: ['CB', 'RB', 'LW'], CDM: ['CM', 'CB'], CM: ['CDM', 'CAM'], CAM: ['CM', 'LW', 'RW', 'ST'], RW: ['LW', 'CAM', 'ST'], LW: ['RW', 'CAM', 'ST'], ST: ['CAM', 'LW', 'RW'] };
  const STAFF = { assistant: '개인 비서', coach: '수석코치', tactics: '전술코치', director: '스포츠 디렉터', scout: '수석 스카우트', analyst: '데이터 분석관', medical: '의무팀장', youth: '유소년 책임자', press: '홍보 담당자' };

  // ── 9.0 G · 운영 방침 ──────────────────────────────────────────────────
  // 처음에는 모두 꺼진 중립값. 꺼짐(off/null) · 추천(prefer) · 제외(strict)를 구분한다.
  const POLICY0 = { shape: '', shape2: '', ageMode: 'off', age: 23, weeklyLimit: null, seniorAge: null, seniorYears: 1, restAfter: null, cupYouth: false, youthStarts: null, youthGoal: null, longGoal: '', longYears: null };
  const POLICY_LABEL = { shape: '기본 전술', shape2: '보조 전술', ageMode: '영입 연령 적용', age: '영입 연령', weeklyLimit: '신규 선수 주급 상한', seniorAge: '베테랑 기준 나이', seniorYears: '베테랑 계약 기간', restAfter: '연속 선발 뒤 휴식', cupYouth: '컵대회 유스 우선', youthStarts: '유스 선발 목표', youthGoal: '유스 주전 정착 목표', longGoal: '장기 목표', longYears: '장기 목표 기한' };
  const inRange = (v, lo, hi) => int(v) && v >= lo && v <= hi;
  function validFields(f) {
    return !!f && typeof f.shape === 'string' && f.shape.length <= 40 && typeof f.shape2 === 'string' && f.shape2.length <= 40 &&
      ['off', 'prefer', 'strict'].includes(f.ageMode) && inRange(f.age, 15, 45) && typeof f.cupYouth === 'boolean' &&
      typeof f.longGoal === 'string' && f.longGoal.length <= 100 && inRange(f.seniorYears, 1, 5) &&
      [['weeklyLimit', 1, 1e10], ['seniorAge', 25, 45], ['restAfter', 1, 10], ['youthStarts', 1, 60], ['youthGoal', 1, 25], ['longYears', 1, 20]]
        .every(([k, l, h]) => f[k] === null || inRange(f[k], l, h));
  }
  function validPolicy(p) { return !!p && int(p.revision) && validFields(p.fields); }
  function newPolicyBook(date) { return { cur: 0, list: [{ revision: 0, at: dateOK(date) ? date : null, fields: Object.assign({}, POLICY0) }] }; }
  function curPolicy(book) { const b = book && Array.isArray(book.list) ? book.list.find(x => x.revision === book.cur) : null; return validPolicy(b) ? b : null; }
  // 바꾸기 전에 무엇이 달라지는지 먼저 보여 준다. 저장하지 않는다.
  function previewPolicy(s, book, db, fields) {
    const old = curPolicy(book); if (!old) return hold('지금 방침을 읽지 못했어요.');
    const f = Object.assign({}, old.fields, fields || {}); if (!validFields(f)) return hold('입력한 값의 범위를 확인해 주세요.');
    const changed = Object.keys(POLICY_LABEL).filter(k => !same(old.fields[k], f[k])).map(k => ({ k, label: POLICY_LABEL[k], from: old.fields[k], to: f[k] }));
    if (!changed.length) return hold('바뀐 내용이 없어요.');
    const a = scoutFilter(s, old), b = scoutFilter(s, { revision: old.revision + 1, fields: f });
    const open = db ? db.tasks.filter(t => ['draft', 'watching', 'held'].includes(t.state) && t.policy === old.revision) : [];
    return { ok: true, base: book.cur, fields: f, changed, candidates: { total: (s.scouts || []).length, before: a.list.length, after: b.list.length, excluded: b.excluded.length, unknown: b.unknown.length }, tasks: open.map(t => ({ id: t.id, title: t.title })) };
  }
  function savePolicy(book, fields, date, base) {
    if (!curPolicy(book) || book.cur !== base) return hold('그사이 방침이 바뀌었어요. 다시 확인해 주세요.');
    if (!validFields(fields)) return hold('입력한 값의 범위를 확인해 주세요.');
    const rev = Math.max.apply(null, book.list.map(x => x.revision)) + 1;
    return { ok: true, book: { cur: rev, list: book.list.concat({ revision: rev, at: dateOK(date) ? date : null, fields: Object.assign({}, fields) }).slice(-30) } };
  }
  // 직전 설정으로 되돌리기도 새 버전이다(과거 결정은 그때 기준을 그대로 가진다).
  function restorePolicy(book, revision, date) {
    const old = book && book.list.find(x => x.revision === revision); if (!old || old.revision === book.cur) return hold('되돌릴 설정이 없어요.');
    return savePolicy(book, old.fields, date, book.cur);
  }

  // ── 자료가 쓸 만한지 ───────────────────────────────────────────────────
  // 경기 중 · 필수 답변 대기 · 연결 끊김에는 새 계산을 하지 않는다.
  function ready(s, p) { return readyWhy(s, p) === ''; }
  function readyWhy(s, p) {
    if (!s || !scopeKey(s.scope)) return '세이브를 불러온 뒤에 할 수 있어요.';
    if (s.phase === 'match') return '경기 중에는 새로 계산하지 않아요. 경기가 끝나면 이어서 할 수 있어요.';
    if (s.fresh !== true) return 'FM 연결을 확인하고 있어요. 새 자료가 들어오면 다시 해 주세요.';
    if (s.phase !== 'desk' || !int(s.revision) || !dateOK(s.date)) return '게임 날짜와 자료 상태를 확인해 주세요.';
    if (!validPolicy(p)) return '운영 방침을 확인해 주세요.';
    return '';
  }

  // ── 9.0 H · 지시 읽기 ──────────────────────────────────────────────────
  // 일반판은 정해진 표현만 받는다. 못 읽으면 입력 폼을 채워 되묻는다. 숫자를 마음대로 바꾸지 않는다.
  const KINDS = {
    wage: { name: '주급 줄이기', unit: '%', lo: 1, hi: 50, def: 10, owner: ['director', 'coach'], route: 'transfer.scenario' },
    rotation: { name: '선발 로테이션', unit: '경기', lo: 1, hi: 3, def: 3, owner: ['coach', 'medical'], route: 'lineup.draft' },
    scout: { name: '영입 후보 추적', unit: '명', lo: 1, hi: 10, def: 5, owner: ['scout', 'director'], route: 'scout.watch' },
    defence: { name: '실점 분석', unit: '경기', lo: 1, hi: 20, def: 10, owner: ['analyst', 'tactics'], route: 'analysis.report' },
    youth: { name: '유스 한 명 키우기', unit: '명', lo: 1, hi: 1, def: 1, owner: ['youth', 'coach'], route: 'academy.goal' },
    digest: { name: '오늘 구단 소식', unit: '건', lo: 1, hi: 1, def: 1, owner: ['press', 'assistant'], route: 'inbox.digest' }
  };
  function validIntent(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || typeof x.kind !== 'string' || !own(KINDS, x.kind)) return false;
    const K = KINDS[x.kind], keys = Object.keys(x);
    if (!Number.isSafeInteger(x.value) || x.value < K.lo || x.value > K.hi) return false;
    const allow = { wage: ['window'], rotation: ['pos'], scout: ['pos', 'until'] }[x.kind] || [];
    if (keys.some(k => k !== 'kind' && k !== 'value' && !allow.includes(k))) return false;
    if (x.kind === 'wage' && !['season', 'recent'].includes(x.window)) return false;
    if (x.kind === 'rotation' && !(x.pos === 'ALL' || own(POS, x.pos))) return false;
    if (x.kind === 'scout' && !(own(POS, x.pos) && (['winter', 'summer', 'window'].includes(x.until) || dateOK(x.until)))) return false;
    return true;
  }
  const POS_WORD = [['LB', /왼쪽풀백|좌측풀백|레프트백|왼쪽수비수|LB/i], ['RB', /오른쪽풀백|우측풀백|라이트백|오른쪽수비수|RB/i], ['CB', /센터백|중앙수비수|중앙수비|CB/i], ['LW', /왼쪽윙|좌측윙|왼쪽윙어|LW/i], ['RW', /오른쪽윙|우측윙|오른쪽윙어|RW/i],
    ['CDM', /수비형미드필더|수비형미드|수미|DM/i], ['CAM', /공격형미드필더|공격형미드|공미|AM/i], ['CM', /중앙미드필더|중앙미드|중미|CM/i], ['GK', /골키퍼|키퍼|GK/i], ['ST', /스트라이커|공격수|최전방|ST/i]];
  function wordPos(t) { const hit = POS_WORD.filter(([, re]) => re.test(t)).map(x => x[0]); return hit.length === 1 || (hit.length === 2 && hit.includes('CDM') && hit.includes('CM')) ? hit[0] : hit.length ? 'MANY' : null; }
  function parseOrder(raw) {
    const ask = (message, form) => ({ ask: message, form: form || null });
    if (typeof raw !== 'string' || raw.length > 240) return ask('한 번에 한 가지 업무만 입력해 주세요.');
    const t = raw.normalize('NFKC').replace(/\s+/g, '').replace(/[.?!~]+$/, '');
    if (!t) return ask('무엇을 맡길까요? 아래에서 골라도 돼요.');
    if (/자동진행|진행해|실행해|저장해|계약해|수락해|확정해|명단제출|제출해|방출해|팔아|거절해|영입해|사줘/.test(t))
      return ask('분석과 계획 작성까지 할 수 있어요. 제출 · 계약 · 이적 확정은 FM에서 직접 해 주세요.');
    const found = [['wage', /주급|급여/], ['rotation', /로테이션|선발계획|선발짜|선발을짜/], ['scout', /추적|후보|관찰/], ['defence', /실점/], ['youth', /유스|유망주|유소년/], ['digest', /구단소식|오늘소식|소식요약|브리핑/]].filter(([, re]) => re.test(t));
    if (/취소|말고|않|하지마|빼고|제외|단,|[;\n<>{}]/.test(t))
      return ask('조건이나 예외가 있어요. 보호 선수와 운영 방침을 확인하고 지시를 나눠 주세요.', found.length === 1 ? { kind: found[0][0], value: KINDS[found[0][0]].def } : null);
    if (found.length !== 1) return ask(found.length ? '업무가 여러 개예요. 하나씩 나눠서 맡겨 주세요.' : '아직 못 맡는 일이에요. 아래 여섯 가지 중에서 골라 주세요.');
    const kind = found[0][0], K = KINDS[kind], P = wordPos(t);
    const num = (re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    if (P === 'MANY') return ask('자리를 하나만 골라 주세요.', { kind, value: K.def });
    let it = null, why = '';
    if (kind === 'wage') { const v = num(/([1-9]\d{0,2})(?:%|퍼센트|프로)/); it = { kind, value: v, window: /최근/.test(t) ? 'recent' : 'season' }; why = '현재 총주급에서 몇 %를 줄일까요? 1~50% 사이로 골라 주세요.'; }
    if (kind === 'rotation') { const v = num(/([1-9]\d?)경기/) || (/세경기/.test(t) ? 3 : /두경기/.test(t) ? 2 : /다음경기|한경기/.test(t) ? 1 : null); it = { kind, value: v, pos: P || 'ALL' }; why = '다음 몇 경기를 짤까요? 1~3경기까지 할 수 있어요.'; }
    if (kind === 'scout') { const v = num(/([1-9]\d?)명/); it = { kind, value: v, pos: P, until: /겨울/.test(t) ? 'winter' : /여름/.test(t) ? 'summer' : /이적시장|마감/.test(t) ? 'window' : null }; why = !P ? '어느 자리 후보를 볼까요?' : !it.until ? '언제까지 추적할까요?' : '몇 명을 추적할까요? 1~10명까지 할 수 있어요.'; }
    if (kind === 'defence') { const v = num(/([1-9]\d?)경기/); it = { kind, value: v }; why = '최근 몇 경기를 볼까요? 1~20경기까지 볼 수 있어요.'; }
    if (kind === 'youth') { const v = num(/([1-9]\d?)명/); it = { kind, value: v == null ? 1 : v }; why = '한 번에 한 명씩 정해요. 한 명으로 시작할까요?'; }
    if (kind === 'digest') it = { kind, value: 1 };
    if (validIntent(it)) return { intent: it };
    const form = {}; Object.keys(it).forEach(k => { if (it[k] != null) form[k] = it[k]; }); return ask(why, form);
  }
  // AI 는 폼을 미리 채울 수만 있다. 규칙이 읽은 숫자와 다르면 버리고, 맞아도 사람이 확인한다.
  function modelProposal(raw, candidate) {
    const r = parseOrder(raw);
    if (!candidate || typeof candidate !== 'object' || typeof candidate.kind !== 'string' || !own(KINDS, candidate.kind)) return { ask: r.ask || '제안을 읽지 못했어요.', form: r.form || null, intent: r.intent };
    const c = { kind: candidate.kind }; ['value', 'pos', 'until', 'window'].forEach(k => { if (own(candidate, k)) c[k] = candidate[k]; });
    if (r.intent) return same(r.intent, candidate) ? { intent: r.intent, review: true } : { intent: r.intent, review: true, note: 'AI 제안이 입력과 달라 쓰지 않았어요.' };
    const typed = (String(raw).match(/\d+/g) || []).map(Number);
    if (c.value != null && typed.length && !typed.includes(c.value)) return { ask: '입력한 숫자와 제안이 달라요. 직접 골라 주세요.', form: r.form || null };
    if (own(c, 'value') && !Number.isSafeInteger(c.value)) delete c.value;
    if (!own(POS, c.pos) && c.pos !== 'ALL') delete c.pos;
    return { ask: '이렇게 이해했어요. 맞는지 확인해 주세요.', form: c, review: true, fromAi: true };
  }

  // ── 선수 가용성 ────────────────────────────────────────────────────────
  // yes = 지금 자료로 막는 이유가 없음, no = 확인된 결장, unknown = 확인 필요(추정하지 않는다)
  function avail(pl, fx) {
    if (!pl) return { st: 'no', why: '명단에 없음' };
    if (pl.gone) return { st: 'no', why: pl.gone };
    if (pl.unreg && fx && fx.kind === 'league') return { st: 'no', why: '등록 명단에 없음' };
    if (pl.unreg) return { st: 'unknown', why: '이 대회 등록 확인 필요' };
    if (pl.injured) { if (!pl.backOn) return { st: 'no', why: '부상' }; if (!fx || fx.date < pl.backOn) return { st: 'no', why: '부상 · ' + md(pl.backOn) + ' 복귀 예상' }; return { st: 'unknown', why: '부상 복귀 예정 · 확인 필요' }; }
    if (pl.banned) return pl.bannedUntil && fx && fx.date > pl.bannedUntil ? { st: 'unknown', why: '징계 끝 확인 필요' } : { st: 'no', why: '출장 정지' };
    if (pl.away) return { st: 'unknown', why: '대표팀 소집 확인 필요' };
    return { st: 'yes', why: '' };
  }
  function md(iso) { return dateOK(iso) ? (+iso.slice(5, 7)) + '.' + (+iso.slice(8, 10)) : ''; }
  const byId = (s, id) => (s.roster || []).find(x => x.id === id) || null;
  const resting = (p, streak) => p.fields.restAfter != null && int(streak) && streak >= p.fields.restAfter;

  // ── 9.0 H · 여섯 업무 ──────────────────────────────────────────────────
  function wages(s, p, it) {
    const all = s.roster, n = it.value;
    if (!uniqueIds(all) || !all.length || !str(s.currency)) return hold('선수단과 통화를 아직 못 읽었어요.');
    const missing = all.filter(x => !int(x.weekly));
    if (missing.length) return hold('주급을 모르는 선수가 ' + missing.length + '명 있어요. 총주급을 0으로 채워 계산하지 않아요.', { missing: missing.map(x => x.name) });
    const payroll = all.reduce((v, x) => v + x.weekly, 0);
    if (!payroll || (int(s.payroll) && s.payroll && Math.abs(s.payroll - payroll) > s.payroll * 0.25)) return hold('선수별 주급 합과 구단 총주급이 많이 달라요. FM 재정 화면을 먼저 확인해 주세요.');
    const recent = it.window === 'recent', used = x => recent ? x.recentMin : x.minutes;
    if (recent && !(int(s.recentN) && s.recentN > 0)) return hold('최근 경기 기록이 없어요. 시즌 기준으로 다시 맡겨 주세요.');
    if (all.some(x => !int(used(x)))) return hold('출전 시간을 모르는 선수가 있어요. 다른 기간으로 다시 맡겨 주세요.');
    const bar = recent ? s.recentN * 10 : Math.round((s.played || 0) * 90 * 0.15);
    if (!recent && !(s.played >= 3)) return hold('이번 시즌 경기가 아직 적어요. 세 경기를 치른 뒤에 다시 볼게요.');
    const cover = s.coverage || {}, count = (xs, pos) => xs.filter(x => x.pos === pos).length;
    let pool = all.filter(x => !x.keep && x.youth !== true && !x.fresh && !(x.injured && !recent) && used(x) <= bar && x.weekly > 0);
    const cut0 = pool.length > 18; if (cut0) pool = pool.slice().sort((a, b) => b.weekly - a.weekly).slice(0, 18);
    const target = Math.ceil(payroll * n / 100); let best = null;
    const ok = g => { const left = all.filter(x => !g.includes(x)); return g.every(x => count(left, x.pos) >= (cover[x.pos] == null ? 1 : cover[x.pos])); };
    // 모자란 금액 → 인원 → 넘친 금액 → 잃는 출전 시간 순으로 작은 묶음을 고른다.
    (function walk(i, g, cut, min) {
      const sc = [Math.max(0, target - cut), g.length, Math.max(0, cut - target), min];
      if (g.length && ok(g)) { const at = best ? sc.findIndex((v, k) => v !== best.sc[k]) : 0; if (!best || (at >= 0 && sc[at] < best.sc[at])) best = { sc, g, cut }; }
      if (i >= pool.length || cut >= target) return;
      for (let k = i; k < pool.length; k++) walk(k + 1, g.concat(pool[k]), cut + pool[k].weekly, min + used(pool[k]));
    })(0, [], 0, 0);
    if (!best) return hold('보호 선수와 자리별 최소 인원을 지키면서 줄일 수 있는 주급이 없어요.');
    const loan = best.g.filter(x => x.age != null && x.age <= 21).map(x => x.name);
    return {
      title: '주급 ' + n + '% 줄이기', summary: ['목표 ', M(target), ' · 정리하면 ', M(best.cut), best.cut >= target ? ' 절감' : [' 절감, ', M(target - best.cut), ' 부족']].flat(),
      rows: best.g.map(x => [x.name + ' · ' + POS[x.pos], (recent ? '최근 ' + s.recentN + '경기 ' : '시즌 ') + used(x) + '분', M(x.weekly)]),
      notes: ['현재 총주급은 선수별 합계예요. 기준은 ' + (recent ? '최근 ' + s.recentN + '경기 ' : '이번 시즌 ') + bar + '분 이하예요.', '주급이 모두 빠진다고 본 가정이에요. 위약금 · 보상금 · 대체 영입비는 빠져 있어요.', '유스 · 보호 선수 · 새로 온 선수는 남기고 자리별 최소 인원을 지켰어요.']
        .concat(cut0 ? ['대상이 많아서 주급이 높은 18명 안에서 비교했어요.'] : []).concat(loan.length ? ['어린 선수(' + loan.join(', ') + ')는 임대도 함께 보세요. 상대 부담 비율을 알아야 절감액을 셀 수 있어요.'] : []),
      data: { playerIds: best.g.map(x => x.id), payroll, target, cut: best.cut, remaining: payroll - best.cut, window: it.window }
    };
  }

  // 한 경기 선발 짜기: 빈 칸을 억지로 채우지 않는다. 한 선수는 한 자리만.
  function pickEleven(s, p, fx, slots, streak, opt) {
    const o = opt || {}, young = fx.kind === 'cup' && p.fields.cupYouth, fixed = o.fixed || {}, used = new Set(Object.values(fixed)), out = {}, why = {};
    Object.assign(out, fixed);
    const cands = slot => s.roster.map(x => {
      const pos = x.also && x.also.includes(slot.pos) ? 0 : x.pos === slot.pos ? 0 : (NEAR[slot.pos] || []).indexOf(x.pos) + 1 || 99;
      if (pos === 99) return null;
      const a = avail(x, fx); if (a.st !== 'yes') return null;
      if (slot.pos !== 'GK' && resting(p, streak[x.id])) return null;
      const base = int(x.level) ? x.level : 60, tired = slot.pos === 'GK' ? 0 : (streak[x.id] || 0) * 3;
      return { x, pos, sc: base - pos * 9 - tired + (young && !pos && x.youth === true ? 40 : 0) + (x.keep ? 6 : 0) + (o.prefer && o.prefer[slot.id] === x.id ? 8 : 0) };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc || a.x.id.localeCompare(b.x.id));
    const open = slots.filter(k => !own(fixed, k.id)), pool = {}; open.forEach(k => { pool[k.id] = cands(k).filter(c => !used.has(c.x.id)); });
    const owner = {}, take = (k, id) => { owner[id] = k; out[k.id] = id; return true; };
    // 1) 자기 자리 선수 → 2) 옆 자리 선수 → 3) 그래도 비면 먼저 고른 선수를 옮겨 본다. 후보가 적은 자리부터.
    const order = open.slice().sort((a, b) => pool[a.id].length - pool[b.id].length || slots.indexOf(a) - slots.indexOf(b));
    [c => !c.pos, () => true].forEach(ok => order.forEach(k => { if (out[k.id]) return; const c = pool[k.id].find(v => ok(v) && !owner[v.x.id]); if (c) take(k, c.x.id); }));
    const move = (k, seen) => pool[k.id].some(c => { if (seen.has(c.x.id)) return false; seen.add(c.x.id); return !owner[c.x.id] || move(owner[c.x.id], seen) ? take(k, c.x.id) : false; });
    order.forEach(k => { if (!out[k.id] && !move(k, new Set())) why[k.id] = pool[k.id].length ? '다른 자리와 겹쳐요' : '뛸 수 있는 선수가 없어요'; });
    return { xi: out, empty: why };
  }
  function rotation(s, p, it) {
    const n = it.value, fx = (s.fixtures || []).slice(0, n), T = s.tactic;
    if (!uniqueIds(s.fixtures) || fx.length < n) return hold('다음 ' + n + '경기 일정이 아직 다 안 나왔어요.');
    if (!uniqueIds(s.roster)) return hold('선수단을 아직 못 읽었어요.');
    if (!T || !Array.isArray(T.slots) || T.slots.length !== 11) return hold('지금 쓰는 전술의 11자리를 못 읽었어요. FM 전술 화면을 한 번 열어 주세요.');
    if (fx.some(f => !f.kind || f.kind === 'unknown')) return hold('대회 종류를 모르는 경기가 있어요.');
    const slots = it.pos === 'ALL' ? T.slots : T.slots.filter(k => k.pos === it.pos);
    if (!slots.length) return hold('지금 전술에는 ' + jos(POS[it.pos], '이', '가') + ' 없어요. 다른 자리를 골라 주세요.');
    const usual = s.xi || {}, streak = {}; let unknownStreak = 0;
    s.roster.forEach(x => { if (int(x.streak)) streak[x.id] = x.streak; else { streak[x.id] = 0; unknownStreak++; } });
    if (p.fields.restAfter != null && unknownStreak === s.roster.length) return hold('연속 선발 기록이 없어서 휴식 방침을 적용할 수 없어요. 경기를 한 번 치른 뒤에 다시 맡겨 주세요.');
    const plans = [], rows = [], empties = [];
    for (const f of fx) {
      const others = {}; if (it.pos !== 'ALL') T.slots.forEach(k => { if (!slots.includes(k) && usual[k.id]) others[k.id] = usual[k.id]; });
      const R = pickEleven(s, p, f, it.pos === 'ALL' ? T.slots : T.slots.filter(k => slots.includes(k) || own(others, k.id)), streak, { fixed: others, prefer: usual });
      slots.forEach(k => { if (R.xi[k.id]) plans.push({ fixtureId: f.id, slot: k.id, playerId: R.xi[k.id] }); else empties.push({ fixtureId: f.id, slot: k.id, why: R.empty[k.id] || '' }); });
      const now = new Set(Object.values(R.xi)), chg = slots.filter(k => R.xi[k.id] && usual[k.id] && R.xi[k.id] !== usual[k.id]);
      rows.push([md(f.date) + ' ' + f.opp, slots.length === 1 ? (R.xi[slots[0].id] ? byId(s, R.xi[slots[0].id]).name : '빈 자리') : chg.length ? chg.slice(0, 4).map(k => byId(s, R.xi[k.id]).name).join(', ') + (chg.length > 4 ? ' 외 ' + (chg.length - 4) + '명' : '') + ' 투입' : '바꿀 자리 없음', f.kind === 'cup' && p.fields.cupYouth ? '유스 우선' : f.comp || '']);
      s.roster.forEach(x => { streak[x.id] = now.has(x.id) ? (streak[x.id] || 0) + 1 : 0; });
    }
    if (!plans.length) return hold('뛸 수 있는 선수와 휴식 방침이 부딪혀서 채울 수 있는 자리가 없어요.');
    return {
      title: '다음 ' + n + '경기 ' + (it.pos === 'ALL' ? '선발 11명' : POS[it.pos]), summary: [T.name + ' 기준 · ' + (empties.length ? '빈 자리 ' + empties.length + '곳은 직접 정해 주세요' : '빈 자리 없음')], rows,
      notes: ['부상 · 출장 정지 · 등록이 확인된 선수는 뺐고, 확인이 필요한 선수도 넣지 않았어요.', p.fields.restAfter == null ? '휴식 방침이 꺼져 있어서 연속 선발이 적은 선수를 조금 먼저 봤어요.' : p.fields.restAfter + '경기 연속 선발 뒤에는 쉬게 했어요. 골키퍼는 빼고 셌어요.', '출전 계획이에요. 체력이나 부상을 보장하지 않아요. 제출은 FM에서 해요.']
        .concat(empties.slice(0, 3).map(e => { const f = fx.find(q => q.id === e.fixtureId); return md(f.date) + ' ' + f.opp + ' ' + POS[T.slots.find(k => k.id === e.slot).pos] + ': ' + (e.why || '비어 있어요'); })),
      data: { plans, empties, tacticId: T.id }
    };
  }

  function scoutFilter(s, p, pos) {
    const f = p.fields, R = { list: [], excluded: [], unknown: [] };
    (s.scouts || []).forEach(x => {
      if (pos && x.pos !== pos) return;
      if (!str(x.id) || !str(x.name) || !int(x.age)) { R.unknown.push({ x, why: '나이를 몰라요' }); return; }
      if (f.weeklyLimit != null) {
        const lo = int(x.weeklyMin) ? x.weeklyMin : x.weekly, hi = int(x.weeklyMax) ? x.weeklyMax : x.weekly;
        if (!int(hi)) { R.unknown.push({ x, why: '주급을 몰라요' }); return; }
        if (lo > f.weeklyLimit) { R.excluded.push({ x, why: '주급 상한 초과' }); return; }
        if (hi > f.weeklyLimit) { R.unknown.push({ x, why: '예상 주급이 상한에 걸쳐요' }); return; }
      }
      if (f.ageMode === 'strict' && x.age > f.age) { R.excluded.push({ x, why: f.age + '세 초과' }); return; }
      R.list.push(x);
    });
    return R;
  }
  function untilDate(s, until) { return dateOK(until) ? until : s.windows ? s.windows[until === 'window' ? 'next' : until] || null : null; }
  function scout(s, p, it) {
    if (!uniqueIds(s.scouts) || !s.scouts.length) return hold('FM 스카우트 보고서에 후보가 없어요. FM 스카우팅에서 먼저 찾아 주세요.');
    const till = untilDate(s, it.until); if (!till) return hold('마감일을 확인하지 못했어요. 날짜를 직접 골라 주세요.', { need: 'until' });
    if (s.date >= till) return hold('그 날짜는 이미 지났어요. 다른 마감일을 골라 주세요.', { need: 'until' });
    const f = p.fields, R = scoutFilter(s, p, it.pos), old = x => f.ageMode !== 'off' && x.age > f.age ? 1 : 0;
    const wage = x => int(x.weekly) ? x.weekly : Infinity;
    const chosen = R.list.slice().sort((a, b) => old(a) - old(b) || (b.fit || 0) - (a.fit || 0) || wage(a) - wage(b) || a.id.localeCompare(b.id)).slice(0, it.value);
    if (!chosen.length) return hold('방침에 맞고 확인된 ' + POS[it.pos] + ' 후보가 없어요. 제외 ' + R.excluded.length + '명 · 정보 부족 ' + R.unknown.length + '명');
    return {
      title: POS[it.pos] + ' 후보 ' + it.value + '명 추적', summary: [md(till) + '까지 · 지금 ' + chosen.length + '명 · 방침 제외 ' + R.excluded.length + '명 · 정보 부족 ' + R.unknown.length + '명'],
      rows: chosen.map(x => [x.name + ' · ' + x.age + '세' + (x.club ? ' · ' + x.club : ''), int(x.weekly) ? M(x.weekly) : '주급 모름', old(x) ? '선호 연령 밖' : int(x.fit) ? '전술 맞춤 ' + x.fit : '']),
      notes: ['FM 스카우트 보고서에 있는 선수만 봤어요. 새 보고서가 들어올 때만 다시 비교해요.', '순위는 ' + (f.ageMode === 'off' ? '' : '선호 연령, ') + '전술 맞춤, 예상 주급 순이에요. 영입 제안은 보내지 않아요.'].concat(chosen.length < it.value ? ['빈 자리 ' + (it.value - chosen.length) + '곳은 억지로 채우지 않았어요.'] : []),
      data: { playerIds: chosen.map(x => x.id), weekly: chosen.map(x => int(x.weekly) ? x.weekly : null), until: till, pos: it.pos, missing: it.value - chosen.length }
    };
  }

  function defence(s, p, it) {
    const n = it.value, games = (s.results || []).slice(0, n);
    if (!uniqueIds(s.results) || games.length < n) return hold('끝난 게 확인된 경기가 ' + games.length + '경기뿐이에요. 경기 수를 줄여 다시 맡겨 주세요.');
    if (!games.every(g => g.confirmed === true && int(g.ga))) return hold('실점이 확인되지 않은 경기가 있어요.');
    const total = games.reduce((v, g) => v + g.ga, 0), clean = games.filter(g => !g.ga).length;
    const full = games.every(g => Array.isArray(g.at) && g.at.length === g.ga && g.at.every(int));
    const band = (a, b) => games.reduce((v, g) => v + g.at.filter(t => t >= a && t <= b).length, 0), bands = full ? [['1~30분', band(0, 30)], ['31~75분', band(31, 75)], ['76분 이후', band(76, 200)]] : null;
    const away = games.filter(g => g.home === false), home = games.filter(g => g.home === true), avg = L => L.length ? (L.reduce((v, g) => v + g.ga, 0) / L.length).toFixed(2) : null;
    const top = bands && total ? bands.slice().sort((a, b) => b[1] - a[1])[0] : null;
    return {
      title: '최근 ' + n + '경기 실점 분석', summary: ['경기당 ' + (total / n).toFixed(2) + '실점 · 무실점 ' + clean + '경기'],
      rows: [['전체 실점', total + '골', n + '경기']].concat(full ? bands.map(b => [b[0], b[1] + '골', total ? Math.round(100 * b[1] / total) + '%' : '-']) : [['시간대별', '보류', '골 시각 누락']])
        .concat(home.length && away.length ? [['홈 / 원정', avg(home) + ' / ' + avg(away), '경기당']] : []),
      notes: ['경기 종료가 확인된 결과만 합했어요. 기간은 ' + md(games[n - 1].date) + '~' + md(games[0].date) + '예요.', full ? '추가 시간 골은 그 시간대에 넣었어요.' : '골 시각이 빠진 경기가 있어서 시간대 비율은 내지 않았어요. 실점 합계는 그대로 맞아요.']
        .concat(top && top[1] >= 2 && top[1] / total >= 0.4 ? [top[0] + '에 실점이 몰려 있어요. 원인은 단정할 수 없으니 다음 경기에서 ' + (top[0] === '76분 이후' ? '교체 시점을 10분 당겨' : top[0] === '1~30분' ? '초반 라인을 한 칸 내려' : '중원 자리를 지켜') + ' 보고 같은 시간대 실점을 비교해 보세요.'] : []),
      data: { fixtureIds: games.map(g => g.id), total, clean, late: full ? band(76, 200) : null, hint: top && top[1] >= 2 && top[1] / total >= 0.4 ? top[0] : null }
    };
  }

  function youthTask(s, p) {
    const L = (s.youths || []).filter(x => str(x.id) && x.homeGrown === true && int(x.starts) && !x.onLoan);
    if (!L.length) return hold('우리 유스 출신으로 확인된 선수가 없어요.');
    const goal = p.fields.youthStarts || 5;
    L.sort((a, b) => (b.starts < goal) - (a.starts < goal) || (b.ready || 0) - (a.ready || 0) || b.starts - a.starts || a.id.localeCompare(b.id));
    const x = L[0], left = Math.max(0, goal - x.starts), fx = (s.fixtures || []).filter(f => f.kind === 'cup').concat((s.fixtures || []).filter(f => f.kind === 'league' && f.home)).slice(0, 2);
    return {
      title: jos(x.name, '을', '를') + ' 주전으로 키우기', summary: ['시즌 선발 ' + x.starts + '회 / 목표 ' + goal + '회'],
      rows: [[x.name + ' · ' + (x.age != null ? x.age + '세 · ' : '') + (POS[x.pos] || ''), '선발 ' + x.starts + '회', left ? left + '회 남음' : '목표 달성']].concat(L.slice(1, 3).map(y => [y.name, '선발 ' + y.starts + '회', '다른 후보'])).concat(fx.map(f => [md(f.date) + ' ' + f.opp, f.comp || '', '기회로 추천'])),
      notes: ['유스 출신과 실제 선발 기록이 확인된 선수만 봤어요. 능력치 추측이나 숨은 잠재력은 쓰지 않았어요.', '선발 횟수는 첫 단계예요. 주전 정착은 시즌이 끝난 뒤 따로 봐요.'].concat(p.fields.youthStarts ? [] : ['목표 횟수는 운영 방침에서 바꿀 수 있어요.']),
      data: { playerId: x.id, target: goal, starts: x.starts }
    };
  }
  function digest(s) {
    const L = (s.news || []).filter(x => x && str(x.id) && str(x.text));
    if (!L.length) return hold('확인된 새 소식이 없어요.');
    return { title: '오늘 구단 소식', summary: ['확인된 소식 ' + L.length + '건'], rows: L.slice(0, 3).map(x => [x.text.slice(0, 120), x.source || 'FM 기록', x.at ? md(x.at) : '']), notes: ['FM에서 읽은 기록이에요. 답변이 필요한 일은 수신함에 따로 남아 있어요.'], data: { sourceIds: L.slice(0, 3).map(x => x.id) } };
  }
  function plan(s, p, intent) {
    if (!validIntent(intent)) return hold('지시 내용을 다시 확인해 주세요.');
    const no = readyWhy(s, p); if (no) return hold(no);
    const r = { wage: wages, rotation, scout, defence, youth: youthTask, digest }[intent.kind](s, p, intent); if (!r.title) return r;
    const K = KINDS[intent.kind];
    return Object.assign({ ok: true, scope: scopeKey(s.scope), revision: s.revision, policy: p.revision, intent, route: K.route, owners: K.owner }, r);
  }

  // ── 업무 저장소(한 커리어 · 분기 · 구단 · 시즌) ────────────────────────
  function newDesk(s) { const scope = scopeKey(s && s.scope); if (!scope) throw new Error('missing career identity'); return { format: FORMAT, scope, version: 0, tasks: [], slots: [], scen: [], receipts: [], inbox: {}, phone: { rev: {}, read: [], sent: [] }, awards: [], done: {} }; }
  function deskOK(db, s) { return !!db && db.format === FORMAT && db.scope === scopeKey(s && s.scope); }
  const LIVE = ['draft', 'watching', 'held', 'review'];
  function next(db, patch) { return Object.assign({}, db, patch, { version: db.version + 1 }); }
  function stamp(db, rid) { return db.receipts.concat(rid).slice(-300); }
  function preview(db, s, p, intent) { if (!deskOK(db, s)) return hold('다른 커리어의 업무예요.'); const r = plan(s, p, intent); return r.ok ? Object.assign(r, { dbVersion: db.version }) : r; }
  function clickOK(click) { return !!click && click.explicit === true && str(click.requestId); }
  const intentKey = it => JSON.stringify([it.kind, it.pos || null, it.until || null, it.window || null]);

  function approve(db, s, p, report, click) {
    if (!report || !report.ok || !clickOK(click) || !deskOK(db, s)) return hold('내용을 확인하고 직접 눌러 주세요.');
    if (db.receipts.includes(click.requestId)) return hold('이미 처리한 요청이에요.');
    const fresh = preview(db, s, p, report.intent);
    if (!fresh.ok || !same(fresh, report)) return hold('선수단, 방침 또는 초안이 바뀌었어요. 새 제안을 확인해 주세요.', { stale: true });
    const twin = db.tasks.find(t => t.intent && LIVE.includes(t.state) && intentKey(t.intent) === intentKey(report.intent));
    if (twin && click.replace !== twin.id) return hold('같은 업무가 이미 있어요. 그 업무를 새 내용으로 바꿀까요?', { twin: twin.id });
    let slots = db.slots, prior = [];
    if (twin) slots = slots.filter(x => x.origin !== twin.id);
    const add = (fresh.data.plans || []).map(x => Object.assign({ minutes: null, benchId: null, policy: p.revision }, x, { origin: click.requestId }));
    const clash = add.map(x => slots.find(v => v.fixtureId === x.fixtureId && v.slot === x.slot)).filter(Boolean).filter(v => !add.some(x => x.fixtureId === v.fixtureId && x.slot === v.slot && x.playerId === v.playerId));
    if (clash.length && click.replaceSlots !== true) return hold('이미 정해 둔 자리가 ' + clash.length + '곳 있어요. 비교하고 바꿀지 정해 주세요.', { clash });
    prior = slots.filter(v => add.some(x => x.fixtureId === v.fixtureId && x.slot === v.slot));
    slots = slots.filter(v => !prior.includes(v)).concat(add);
    const dup = duplicate(slots); if (dup) return hold('한 경기에 같은 선수가 두 자리에 들어가요. 먼저 그 경기를 정리해 주세요.', { dup });
    const task = { id: click.requestId, kind: fresh.intent.kind, title: fresh.title, route: fresh.route, owners: fresh.owners, created: s.date, policy: p.revision, revision: s.revision, intent: fresh.intent, data: fresh.data, summary: fresh.summary, rows: fresh.rows, notes: fresh.notes, prior, state: fresh.intent.kind === 'scout' ? 'watching' : fresh.intent.kind === 'digest' ? 'done' : 'draft' };
    const tasks = trimTasks((twin ? db.tasks.map(t => t.id === twin.id ? Object.assign({}, t, { state: 'replaced', by: task.id }) : t) : db.tasks).concat(task));
    return { ok: true, db: next(db, { tasks, slots, receipts: stamp(db, click.requestId) }), id: task.id };
  }
  function trimTasks(L) { const open = L.filter(t => LIVE.includes(t.state)), rest = L.filter(t => !LIVE.includes(t.state)).slice(-60); return L.filter(t => open.includes(t) || rest.includes(t)); }
  function duplicate(slots) { const seen = {}; for (const x of slots) { const k = x.fixtureId + '\n' + x.playerId; if (seen[k]) return { fixtureId: x.fixtureId, playerId: x.playerId, slots: [seen[k], x.slot] }; seen[k] = x.slot; } return null; }
  function setState(db, id, from, to, extra) { if (!db.tasks.some(t => t.id === id && from.includes(t.state))) return hold('지금은 바꿀 수 없는 업무예요.'); return { ok: true, db: next(db, Object.assign({ tasks: db.tasks.map(t => t.id === id ? Object.assign({}, t, { state: to }) : t) }, extra || {})) }; }
  const holdTask = (db, id) => { const t = db.tasks.find(x => x.id === id); return t && t.state === 'held' ? hold('이미 보류한 업무예요.') : setState(db, id, ['draft', 'watching', 'review'], 'held'); };
  const resumeTask = (db, id) => { const t = db.tasks.find(x => x.id === id); return setState(db, id, ['held'], t && t.kind === 'scout' ? 'watching' : 'draft'); };
  // 취소: 이 업무가 쓴 자리 중 아직 그대로인 것만 거둔다. 나중에 고친 자리와 그 전 값은 건드리지 않는다.
  function cancelTask(db, id) {
    const t = db.tasks.find(x => x.id === id); if (!t || !LIVE.includes(t.state)) return hold('취소할 수 없는 업무예요.');
    const mine = db.slots.filter(x => x.origin === id), back = (t.prior || []).filter(v => mine.some(x => x.fixtureId === v.fixtureId && x.slot === v.slot));
    const slots = db.slots.filter(x => x.origin !== id).concat(back); if (duplicate(slots)) return setState(db, id, LIVE, 'cancelled', { slots: db.slots.filter(x => x.origin !== id) });
    return setState(db, id, LIVE, 'cancelled', { slots });
  }
  // 후보 추적: FM 이 새 자료를 준 뒤에만 다시 계산하고, 바뀐 것이 있을 때 안건 하나를 만든다. 원래 목록은 승인 전까지 그대로다.
  function refreshWatch(db, s, p, id) {
    const t = db.tasks.find(x => x.id === id); if (!t || !['watching', 'review'].includes(t.state) || !deskOK(db, s)) return hold('추적 중인 업무가 아니에요.');
    if (!dateOK(s.date) || s.date < t.created) return hold('게임 날짜가 뒤로 갔어요. 분기를 먼저 확인해 주세요.', { back: true });
    if (s.date >= t.data.until) return { ok: true, state: 'expired', db: next(db, { tasks: db.tasks.map(x => x.id === id ? Object.assign({}, x, { state: 'expired', change: null }) : x) }) };
    if (t.policy !== p.revision) return hold('방침이 바뀌었어요. 다시 검토해 주세요.', { stale: true });
    const no = readyWhy(s, p); if (no) return hold(no);
    const n = plan(s, p, Object.assign({}, t.intent, { until: t.data.until })); if (!n.ok) return n;
    const a = t.data.playerIds, b = n.data.playerIds, w = (d, q) => { const i = d.playerIds.indexOf(q); return i < 0 || !d.weekly ? null : d.weekly[i]; };
    const ch = { added: b.filter(x => !a.includes(x)), removed: a.filter(x => !b.includes(x)), price: b.filter(x => a.includes(x) && w(t.data, x) !== w(n.data, x)).map(x => ({ id: x, from: w(t.data, x), to: w(n.data, x) })) };
    if (!ch.added.length && !ch.removed.length && !ch.price.length) return { ok: true, state: 'same', db };
    const sig = hash([ch.added, ch.removed, ch.price]); if (t.change && t.change.sig === sig) return { ok: true, state: 'review', db, same: true };
    return { ok: true, state: 'review', db: next(db, { tasks: db.tasks.map(x => x.id === id ? Object.assign({}, x, { state: 'review', change: Object.assign({ sig, at: s.date, data: n.data, rows: n.rows, summary: n.summary }, ch) }) : x) }) };
  }
  function acceptWatch(db, id, sig, click) {
    const t = db.tasks.find(x => x.id === id); if (!t || t.state !== 'review' || !t.change || t.change.sig !== sig || !clickOK(click)) return hold('바뀐 내용을 다시 확인해 주세요.');
    if (db.receipts.includes(click.requestId)) return hold('이미 처리한 요청이에요.');
    return { ok: true, db: next(db, { receipts: stamp(db, click.requestId), tasks: db.tasks.map(x => x.id === id ? Object.assign({}, x, { state: 'watching', data: t.change.data, rows: t.change.rows, summary: t.change.summary, change: null }) : x) }) };
  }

  // ── 8.0 C · 경기 준비 ──────────────────────────────────────────────────
  function draftOf(db, fixtureId) { const o = {}; db.slots.forEach(x => { if (x.fixtureId === fixtureId) o[x.slot] = x; }); return o; }
  // 한 자리 넣기 · 빼기. 방침과 다르면 이번 경기만 예외로 남긴다(다음 경기와 기본 방침은 그대로).
  function setSlot(db, s, p, x, click) {
    if (!deskOK(db, s) || !clickOK(click)) return hold('내용을 확인하고 직접 눌러 주세요.');
    if (db.receipts.includes(click.requestId)) return hold('이미 처리한 요청이에요.');
    const f = (s.fixtures || []).find(q => q.id === x.fixtureId), k = s.tactic && s.tactic.slots.find(q => q.id === x.slot); if (!f || !k) return hold('경기나 전술 자리가 바뀌었어요. 다시 골라 주세요.');
    const rest = db.slots.filter(v => !(v.fixtureId === f.id && v.slot === k.id));
    if (x.playerId == null) return { ok: true, db: next(db, { slots: rest, receipts: stamp(db, click.requestId) }) };
    const pl = byId(s, x.playerId), a = avail(pl, f); if (a.st === 'no') return hold((pl ? pl.name + ': ' : '') + a.why);
    const at = rest.find(v => v.fixtureId === f.id && v.playerId === x.playerId); if (at) return hold(pl.name + '은(는) 이 경기에서 ' + slotName(s, at.slot) + ' 자리에 있어요.', { dup: at.slot });
    const ex = resting(p, pl.streak) && f.id === (s.fixtures[0] || {}).id && k.pos !== 'GK';
    if (ex && click.allowException !== true) return hold(pl.streak + '경기 연속 선발이에요. 이번 경기만 방침 예외로 둘까요?', { exception: true });
    const row = { fixtureId: f.id, slot: k.id, playerId: pl.id, minutes: int(x.minutes) && x.minutes <= 120 ? x.minutes : null, benchId: null, origin: click.requestId, policy: p.revision, exception: ex || undefined };
    return { ok: true, db: next(db, { slots: rest.concat(row), receipts: stamp(db, click.requestId) }), unknown: a.st === 'unknown' ? a.why : '' };
  }
  function copyCurrent(db, s, fixtureId, click) {
    if (!deskOK(db, s) || !clickOK(click) || !s.xi || !s.tactic) return hold('지금 명단을 아직 못 읽었어요.');
    const f = (s.fixtures || []).find(q => q.id === fixtureId); if (!f) return hold('경기 일정이 바뀌었어요.');
    const add = s.tactic.slots.filter(k => s.xi[k.id] && avail(byId(s, s.xi[k.id]), f).st !== 'no').map(k => ({ fixtureId, slot: k.id, playerId: s.xi[k.id], minutes: null, benchId: null, origin: click.requestId }));
    if (!add.length) return hold('옮길 수 있는 선수가 없어요.');
    return { ok: true, db: next(db, { slots: db.slots.filter(x => x.fixtureId !== fixtureId).concat(add), receipts: stamp(db, click.requestId) }), n: add.length };
  }
  function slotName(s, id) { const k = s.tactic && s.tactic.slots.find(x => x.id === id); return k ? (k.label || POS[k.pos] || id) : id; }
  function checkLineup(s, db, fixtureId) {
    const f = (s.fixtures || []).find(q => q.id === fixtureId), D = draftOf(db, fixtureId), R = { bad: [], ask: [], empty: [] }; if (!f || !s.tactic) return R;
    s.tactic.slots.forEach(k => { const x = D[k.id]; if (!x) { R.empty.push(k.id); return; } const pl = byId(s, x.playerId), a = avail(pl, f); if (a.st === 'no') R.bad.push({ slot: k.id, name: pl ? pl.name : '?', why: a.why }); else if (a.st === 'unknown') R.ask.push({ slot: k.id, name: pl.name, why: a.why }); });
    Object.keys(D).forEach(id => { if (!s.tactic.slots.some(k => k.id === id)) R.bad.push({ slot: id, name: '', why: '지금 전술에 없는 자리' }); });
    const dup = duplicate(Object.values(D)); if (dup) R.bad.push({ slot: dup.slots.join(' · '), name: (byId(s, dup.playerId) || {}).name || '', why: '두 자리에 겹쳐 있어요' });
    if (f.kind === 'unknown') R.ask.push({ slot: '', name: '', why: '대회 규정 확인 필요' });
    return R;
  }
  // 계획과 실제 선발은 따로 적는다. 결과가 확인되지 않으면 판단하지 않는다.
  function compareResult(db, s, r) {
    if (!db || !r || db.scope !== scopeKey(r.scope || s.scope) || r.confirmed !== true || !str(r.id) || !Array.isArray(r.xi) || r.xi.length < 11) return hold('경기 기록 확인을 기다리고 있어요.');
    const plan0 = db.slots.filter(x => x.fixtureId === r.id); if (!plan0.length) return hold('이 경기에는 세워 둔 계획이 없어요.');
    const real = new Set(r.xi), want = new Set(plan0.map(x => x.playerId)); return { ok: true, id: r.id, kept: plan0.filter(x => real.has(x.playerId)).map(x => x.playerId), missed: plan0.filter(x => !real.has(x.playerId)).map(x => x.playerId), extra: plan0.length >= 11 ? r.xi.filter(x => !want.has(x)) : [] };
  }

  // ── 8.0 C · 이적 가정 ──────────────────────────────────────────────────
  const COST = [['cash', '즉시 이적료'], ['instalments', '확정 분할금'], ['weekly', '주급'], ['weeks', '계약 기간(주)'], ['signing', '계약금'], ['fees', '확정 수수료']];
  function guaranteed(o) {
    if (!o || !str(o.currency)) return { total: null, missing: ['통화'] };
    const missing = COST.filter(([k]) => !int(o[k])).map(x => x[1]); if (missing.length) return { total: null, missing };
    const t = o.cash + o.instalments + o.weekly * o.weeks + o.signing + o.fees; return Number.isSafeInteger(t) ? { total: t, missing: [] } : { total: null, missing: ['금액 범위'] };
  }
  function compareScen(list) {
    const cur = new Set(list.map(x => x.cost && x.cost.currency)); if (cur.size > 1) return hold('통화가 달라서 바로 비교할 수 없어요. 한 통화로 맞춰 주세요.');
    const T = list.map(x => guaranteed(x.cost)); return { ok: true, totals: T, best: T.every(x => x.total != null) ? T.map(x => x.total).indexOf(Math.min.apply(null, T.map(x => x.total))) : null };
  }
  function addScen(db, s, x, click) {
    if (!deskOK(db, s) || !clickOK(click) || !x || !str(x.playerId) || !own(POS, x.pos)) return hold('후보와 자리를 확인해 주세요.'); if (db.receipts.includes(click.requestId)) return hold('이미 처리한 요청이에요.');
    const old = db.scen.find(v => v.playerId === x.playerId), row = { id: old ? old.id : click.requestId, playerId: x.playerId, name: x.name || '', pos: x.pos, cost: Object.assign({ currency: s.currency }, x.cost), conditional: int(x.conditional) ? x.conditional : null, at: s.date, revision: old ? old.revision + 1 : 1 };
    if (!old && db.scen.length >= 12) return hold('이적 가정은 12개까지 둘 수 있어요. 하나를 지우고 추가해 주세요.');
    return { ok: true, id: row.id, db: next(db, { scen: old ? db.scen.map(v => v === old ? row : v) : db.scen.concat(row), receipts: stamp(db, click.requestId) }) };
  }
  function dropScen(db, id) { return db.scen.some(x => x.id === id) ? { ok: true, db: next(db, { scen: db.scen.filter(x => x.id !== id) }) } : hold('이미 지운 가정이에요.'); }

  // ── 8.0 B · 통합 수신함 ────────────────────────────────────────────────
  // FM 업무(FM이 스스로 세는 목록) → 오늘 마감 → 판단 필요 → 참고. 읽음 · 보류 · FM에서 확인 중 · 처리 확인은 서로 다르다.
  const TIER = ['FM 업무 · 답변 필요', '오늘 마감', '판단 필요', '참고'];
  function mergeInbox(db, s, items) {
    const seen = {}, out = [];
    (items || []).forEach(x => { if (!x || !str(x.id) || !str(x.title)) return; const rev = hash([x.title, x.body || '', x.deadline || '', x.amount == null ? '' : x.amount]), cur = seen[x.id]; if (cur) { if ((x.order || 0) >= (cur.order || 0)) Object.assign(cur, x, { rev }); return; } seen[x.id] = Object.assign({}, x, { rev }); out.push(seen[x.id]); });
    return out.map(x => {
      const m = db.inbox[x.id] || {}, moved = m.rev != null && m.rev !== x.rev, done = x.done === true;
      const tier = x.required && !done ? 0 : x.due && dateOK(x.due) && dateOK(s.date) && x.due <= s.date && !done ? 1 : x.ask && !done ? 2 : 3;
      return Object.assign(x, { tier, st: done ? 'done' : moved ? 'new' : m.st || 'new', moved, late: !!(x.due && dateOK(x.due) && x.due < s.date && !done) });
    }).sort((a, b) => a.tier - b.tier || (a.due || '9999') .localeCompare(b.due || '9999') || (a.st === 'done') - (b.st === 'done') || (b.at || '').localeCompare(a.at || ''));
  }
  function markInbox(db, item, st) {
    if (!item || !['read', 'held', 'fm'].includes(st)) return hold('바꿀 수 없는 상태예요.'); if (st === 'held' && item.tier === 0) return hold('FM이 답을 기다리는 일이라 미룰 수 없어요.');
    const keep = Object.assign({}, db.inbox); keep[item.id] = { rev: item.rev, st }; const ks = Object.keys(keep); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(k => { delete keep[k]; });
    return { ok: true, db: next(db, { inbox: keep }) };
  }

  // ── 9.2 J · 스태프 회의 ────────────────────────────────────────────────
  const MEET = { lineup: '선발 회의', buy: '영입 회의', sell: '매각 회의', tactic: '전술 회의', youth: '육성 회의' };
  function voice(role, text, source, side) { return { role, name: STAFF[role], text, source: source || null, side: side || '' }; }
  function meetLineup(db, s, p, sub) {
    const f = (s.fixtures || []).find(x => x.id === sub.fixtureId), k = s.tactic && s.tactic.slots.find(x => x.id === sub.slot); if (!f || !k) return hold('경기나 전술 자리가 바뀌었어요.');
    const cur = db.slots.find(x => x.fixtureId === f.id && x.slot === k.id) || null, main = byId(s, sub.regular), alt = byId(s, sub.reserve); if (!main || !alt || main === alt) return hold('비교할 두 선수를 확인해 주세요.');
    const mA = avail(main, f), aA = avail(alt, f), lim = s.limits && own(s.limits, main.id) ? s.limits[main.id] : null, rest = k.pos !== 'GK' && resting(p, main.streak), young = f.kind === 'cup' && p.fields.cupYouth && alt.youth === true;
    if (lim !== null && !inRange(lim, 0, 90)) return hold('출전 제한 시간을 확인해 주세요.');
    const src = 'fm:' + s.revision, V = [], num = x => typeof x === 'number' && Number.isFinite(x);
    V.push(int(main.streak) ? voice('coach', main.streak ? jos(main.name, '이', '가') + ' ' + main.streak + '경기 연속 선발이에요. ' + (rest ? '휴식 방침에 닿아서 ' + jos(alt.name, '을', '를') + ' 권해요.' : main.streak >= 3 ? '피로가 쌓일 때라 교체도 생각해 보세요.' : '이번 경기는 그대로 가도 괜찮아요.') : jos(main.name, '은', '는') + ' 지난 경기를 쉬었어요. 선발로 돌아올 수 있어요.', src, rest || main.streak >= 3 ? 'rest' : 'start') : voice('coach', '연속 선발 기록을 아직 확인하지 못했어요.', null));
    V.push(num(main.rating) && num(alt.rating) ? voice('tactics', '시즌 평점은 ' + main.name + ' ' + main.rating.toFixed(2) + ', ' + alt.name + ' ' + alt.rating.toFixed(2) + '예요. ' + (Math.abs(main.rating - alt.rating) < 0.1 ? '전력 차이는 작아 보여요.' : jos(main.rating > alt.rating ? main.name : alt.name, '을', '를') + ' 쓰는 쪽이 지금 흐름에는 맞아요.'), src, Math.abs(main.rating - alt.rating) < 0.1 ? '' : main.rating > alt.rating ? 'start' : 'rest') : voice('tactics', '두 선수를 견줄 평점 기록이 부족해서 판단을 미뤄요.', null));
    V.push(lim !== null ? voice('medical', jos(main.name, '은', '는') + ' ' + (lim ? lim + '분까지만 뛸 수 있어요.' : '이번 경기에 뛸 수 없어요.'), src, lim < 90 ? 'rest' : '') : voice('medical', mA.st === 'yes' ? '확인된 부상은 없어요. 출전 시간 제한 자료도 없어요.' : main.name + ': ' + mA.why, mA.st === 'yes' ? null : src, mA.st === 'no' ? 'rest' : ''));
    if (alt.youth === true || p.fields.cupYouth) V.push(voice('youth', young ? '컵대회 유스 우선 방침이에요. ' + alt.name + '에게 선발 기회를 줄 수 있어요.' : alt.youth === true ? alt.name + '의 이번 시즌 선발은 ' + (int(alt.starts) ? alt.starts + '회' : '미확인') + '예요. 이 경기는 유스 우선 조건은 아니에요.' : '컵대회 유스 우선 조건에 맞는 선수는 아니에요.', src, young ? 'rest' : ''));
    const ch = [], free = x => !db.slots.some(v => v.fixtureId === f.id && v.slot !== k.id && v.playerId === x.id);
    if (aA.st === 'yes') ch.push({ id: 'rest', playerId: alt.id, benchId: null, minutes: null, label: alt.name + ' 선발', detail: main.name + ' 휴식', exception: false, busy: !free(alt) });
    if (mA.st === 'yes' && aA.st === 'yes' && (lim === null || lim >= 60)) ch.push({ id: 'split', playerId: main.id, benchId: alt.id, minutes: 60, label: main.name + ' 60분', detail: alt.name + ' 교체 준비 · 교체는 FM에서 직접', exception: rest || young, busy: !free(main) });
    if (mA.st === 'yes' && (lim === null || lim === 90)) ch.push({ id: 'start', playerId: main.id, benchId: null, minutes: null, label: main.name + ' 선발', detail: '교체 시점은 경기에서 판단', exception: rest || young, busy: !free(main) });
    if (!ch.length) return hold('두 선수 모두 지금 자료로는 선발을 권할 수 없어요.');
    return { title: f.opp + '전 ' + (k.label || POS[k.pos]) + ', 누가 좋을까요?', affects: md(f.date) + ' ' + f.opp + ' · ' + (k.label || POS[k.pos]) + ' 한 자리', expires: f.date, voices: V, choices: ch, old: cur, owner: 'coach' };
  }
  function meetBuy(db, s, p, sub) {
    const L = (sub.ids || []).map(id => (s.scouts || []).find(x => x.id === id)).filter(Boolean).slice(0, 2); if (!L.length) return hold('비교할 영입 후보가 없어요.');
    const f = p.fields, src = 'scout:' + s.revision, out = x => f.ageMode === 'strict' && int(x.age) && x.age > f.age || f.weeklyLimit != null && int(x.weekly) && x.weekly > f.weeklyLimit;
    const a = L[0], b = L[1], V = [], W = L.every(x => int(x.weekly)), budget = s.wageLeft;
    V.push(voice('director', W && b ? ['예상 주급 차이는 ', M(Math.abs(a.weekly - b.weekly)), '예요. ' + (int(budget) ? '남은 주급 예산은 ' : '남은 주급 예산은 확인이 필요해요.')].concat(int(budget) ? [M(budget), '예요.'] : []) : '주급을 모르는 후보가 있어서 비용 비교는 미뤄요.', W ? src : null, W && b ? (a.weekly > b.weekly ? 'b' : 'a') : ''));
    V.push(voice('scout', L.every(x => int(x.age)) ? L.map(x => x.name + ' ' + x.age + '세').join(', ') + (f.ageMode !== 'off' ? '. 방침 연령은 ' + f.age + '세 이하예요.' : '예요.') : '나이가 확인되지 않은 후보가 있어요.', src, b && int(a.age) && int(b.age) ? (a.age <= b.age ? 'a' : 'b') : ''));
    V.push(voice('coach', L.every(x => int(x.fit)) && b ? '우리 전술 맞춤은 ' + a.name + ' ' + a.fit + ', ' + b.name + ' ' + b.fit + '이에요.' : '전술 맞춤 자료가 부족해요.', L.every(x => int(x.fit)) ? src : null, b && int(a.fit) && int(b.fit) ? (a.fit >= b.fit ? 'a' : 'b') : ''));
    const ch = L.filter(x => !out(x)).map((x, i) => ({ id: 'pick:' + x.id, playerId: x.id, label: x.name + ' 우선 검토', detail: int(x.weekly) ? ['예상 주급 ', M(x.weekly)] : '주급 확인 필요', exception: f.ageMode === 'prefer' && int(x.age) && x.age > f.age }));
    const dropped = L.filter(out).map(x => x.name); if (!ch.length) return hold('방침에서 제외한 후보뿐이에요: ' + dropped.join(', '));
    ch.push({ id: 'wait', label: '이번에는 보류', detail: '후보는 그대로 추적', exception: false });
    return { title: (POS[L[0].pos] || '') + ' 영입, 누구를 먼저 볼까요?', affects: '이적 가정만 바뀌고 제안은 보내지 않아요', expires: s.windows && s.windows.close || addDays(s.date, 30), voices: V, choices: ch, dropped, owner: 'director' };
  }
  function meetSell(db, s, p, sub) {
    const x = byId(s, sub.playerId); if (!x) return hold('선수가 명단에 없어요.'); const src = 'fm:' + s.revision, mates = s.roster.filter(v => v.pos === x.pos && v !== x && !v.gone), need = (s.coverage || {})[x.pos] || 1, short = mates.length < need, V = [];
    V.push(voice('director', int(x.weekly) ? ['팔면 주급 ', M(x.weekly), '이 빠져요. 이적료는 실제 제안이 와야 알 수 있어요.'] : '주급을 확인하지 못했어요.', int(x.weekly) ? src : null, 'sell'));
    V.push(voice('tactics', POS[x.pos] + ' 자리에 ' + mates.length + '명이 남아요. ' + (short ? '최소 ' + need + '명보다 적어서 공백이 생겨요.' : '당장 공백은 없어요.'), src, short ? 'keep' : 'sell'));
    const y = mates.filter(v => v.youth === true).sort((a, b) => (b.starts || 0) - (a.starts || 0))[0]; V.push(voice('youth', y ? y.name + '에게 기회가 갈 수 있어요. 이번 시즌 선발은 ' + (int(y.starts) ? y.starts + '회' : '미확인') + '예요.' : '이 자리를 이을 유스는 아직 없어요.', src, y ? 'sell' : 'keep'));
    return { title: jos(x.name, '을', '를') + ' 팔아도 될까요?', affects: '매각 메모만 남기고 FM에는 아무것도 보내지 않아요', expires: addDays(s.date, 30), voices: V, owner: 'director', choices: [{ id: 'keep', label: '지키기', detail: '보호 선수로 메모', exception: false, playerId: x.id }, { id: 'after', label: '대체 선수를 구한 뒤 팔기', detail: '영입 후보를 먼저 찾아요', exception: false, playerId: x.id }].concat(short ? [] : [{ id: 'sell', label: '좋은 제안이면 팔기', detail: '조건은 FM에서 직접 결정', exception: false, playerId: x.id }]) };
  }
  function meetTactic(db, s, p) {
    const n = Math.min(10, (s.results || []).length), R = n >= 5 ? defence(s, p, { value: n }) : null; if (!R || !R.title) return hold('실점을 볼 경기가 부족해요. 다섯 경기 이상 필요해요.'); const f = (s.fixtures || [])[0]; if (!f) return hold('시험해 볼 다음 경기가 없어요.');
    if (!R.data.hint) return hold('실점이 한 시간대에 몰려 있지 않아서 회의할 만한 근거가 없어요.');
    const src = 'results:' + hash(R.data.fixtureIds), late = R.data.hint === '76분 이후', V = [voice('analyst', '최근 ' + n + '경기 ' + R.data.total + '실점이고 ' + R.data.hint + '에 가장 많아요. 표본이 작아서 원인을 단정할 수는 없어요.', src, 'try'), voice('tactics', late ? '교체를 10분 앞당기고 라인을 한 칸 내려 보는 방법이 있어요.' : R.data.hint === '1~30분' ? '처음 30분만 라인을 한 칸 내려 보는 방법이 있어요.' : '수비형 미드 한 명이 자리를 지키게 해 보는 방법이 있어요.', src, 'try'), voice('coach', '무실점도 ' + R.data.clean + '경기 있었어요. 잘되던 틀을 크게 바꾸지 않는 편이 안전해요.', src, 'keep')];
    return { title: f.opp + '전, 수비를 조금 바꿔 볼까요?', affects: '다음 한 경기 메모 · FM 전술은 직접 바꿔요', expires: f.date, voices: V, owner: 'tactics', choices: [{ id: 'try', label: '한 경기만 시험', detail: R.data.hint + ' 실점을 전후로 비교', exception: false, fixtureId: f.id }, { id: 'keep', label: '지금 틀 유지', detail: '다음 회의까지 지켜보기', exception: false }] };
  }
  function meetYouth(db, s, p, sub) {
    const x = (s.youths || []).find(v => v.id === sub.playerId); if (!x || !int(x.starts)) return hold('유스 선수의 실제 기록을 확인해 주세요.'); const goal = p.fields.youthStarts || 5, left = Math.max(0, goal - x.starts), g = s.remaining, src = 'youth:' + s.revision, seniors = s.roster.filter(v => v.pos === x.pos && v.id !== x.id && v.youth !== true).length;
    return { title: x.name + ', 어떻게 키울까요?', affects: '육성 목표 메모만 바뀌어요', expires: addDays(s.date, 45), owner: 'youth', voices: [voice('youth', '선발 ' + x.starts + '회예요. 목표까지 ' + left + '회 남았어요.', src, left ? 'loan' : 'play'), voice('coach', '같은 자리에 선배가 ' + seniors + '명 있어요.' + (int(g) ? ' 남은 리그 경기는 ' + g + '경기예요.' : ''), src, seniors >= 2 ? 'loan' : 'play'), voice('director', x.loanOffer ? '임대 제의가 와 있어요. 출전 약속을 원문에서 확인해 주세요.' : '확인된 임대 제의는 아직 없어요.', x.loanOffer ? src : null, x.loanOffer ? 'loan' : '')],
      choices: [{ id: 'play', label: '1군에서 기회 주기', detail: '컵과 홈 경기부터', exception: false, playerId: x.id }, { id: 'loan', label: '임대 알아보기', detail: 'FM에서 직접 명단에 올려요', exception: false, playerId: x.id }, { id: 'wait', label: '지켜보기', detail: '목표는 그대로', exception: false, playerId: x.id }] };
  }
  function convene(type, db, s, p, sub) {
    if (!own(MEET, type) || !deskOK(db, s)) return hold('다른 커리어의 회의예요.'); const no = readyWhy(s, p); if (no) return hold(no);
    const r = { lineup: meetLineup, buy: meetBuy, sell: meetSell, tactic: meetTactic, youth: meetYouth }[type](db, s, p, sub || {}); if (!r.title) return r;
    const sides = new Set(r.voices.map(v => v.side).filter(Boolean)), id = JSON.stringify([type, sub && (sub.fixtureId || sub.playerId || (sub.ids || []).join()) || '', sub && sub.slot || '']);
    return Object.assign({ ok: true, type, id, sub: sub || {}, scope: db.scope, policy: p.revision, evidence: hash([r.voices, r.choices, p.revision]), conflict: sides.size > 1 }, r);
  }
  // 의견이 갈리는 일만, 같은 근거로는 한 번만 부른다. 사람이 직접 여는 회의는 언제든 할 수 있다.
  function dueMeetings(db, s, p) {
    if (!ready(s, p) || !deskOK(db, s)) return []; const out = [], push = m => { if (m.ok && m.conflict && db.done[m.id] !== m.evidence) out.push(m); };
    const f = (s.fixtures || [])[0];
    if (f && s.tactic && s.xi && daysBetween(s.date, f.date) <= 4) s.tactic.slots.forEach(k => { const m = byId(s, s.xi[k.id]); if (!m || k.pos === 'GK' || !(m.streak >= (p.fields.restAfter || 5)) || out.length >= 1) return; const busy = new Set(Object.values(s.xi)); const alt = s.roster.filter(x => x.pos === k.pos && !busy.has(x.id) && avail(x, f).st === 'yes').sort((a, b) => (b.level || 0) - (a.level || 0))[0]; if (alt) push(convene('lineup', db, s, p, { fixtureId: f.id, slot: k.id, regular: m.id, reserve: alt.id })); });
    const w = db.tasks.find(t => t.kind === 'scout' && t.state === 'watching' && t.data.playerIds.length >= 2); if (w) push(convene('buy', db, s, p, { ids: w.data.playerIds.slice(0, 2) }));
    const c = db.tasks.find(t => t.kind === 'wage' && t.state === 'draft'); if (c) push(convene('sell', db, s, p, { playerId: c.data.playerIds[0] }));
    push(convene('tactic', db, s, p, {})); const y = db.tasks.find(t => t.kind === 'youth' && t.state === 'draft'); if (y) push(convene('youth', db, s, p, { playerId: y.data.playerId }));
    return out;
  }
  function decide(db, s, p, meeting, act) {
    if (!meeting || !meeting.ok || !clickOK(act)) return hold('감독의 확인이 필요해요.'); if (db.receipts.includes(act.requestId)) return hold('이미 반영한 결정이에요.');
    const live = convene(meeting.type, db, s, p, meeting.sub); if (!live.ok || live.evidence !== meeting.evidence || !same(live.old || null, meeting.old || null)) return hold('자료나 초안이 바뀌었어요. 회의를 새로 확인해 주세요.', { stale: true });
    const c = live.choices.find(x => x.id === act.choice); if (!c) return hold('지금 고를 수 있는 선택이 아니에요.'); if (c.busy) return hold('같은 경기의 다른 자리와 겹쳐요. 그 자리를 먼저 바꿔 주세요.');
    const need = []; if (c.exception && act.allowException !== true) need.push('exception'); if (live.old && live.old.playerId !== c.playerId && act.replace !== true) need.push('replace');
    if (need.length) return hold(need.includes('exception') ? '이번 경기에만 방침 예외로 둘지 확인해 주세요.' : '이미 정해 둔 선수가 있어요. 바꿀지 확인해 주세요.', { need });
    let slots = db.slots; const row = live.type === 'lineup' ? { fixtureId: live.sub.fixtureId, slot: live.sub.slot, playerId: c.playerId, minutes: c.minutes, benchId: c.benchId, origin: act.requestId, policy: p.revision, exception: c.exception || undefined } : null;
    if (row) { slots = slots.filter(x => !(x.fixtureId === row.fixtureId && x.slot === row.slot)).concat(row); if (duplicate(slots)) return hold('같은 경기의 다른 자리와 겹쳐요.'); }
    const task = { id: act.requestId, kind: 'meeting', type: live.type, state: 'draft', title: live.title, created: s.date, policy: p.revision, revision: s.revision, owners: [live.owner], route: live.type === 'lineup' ? 'lineup.draft' : 'memo', meeting: live.id, evidence: live.evidence, sources: live.voices.map(v => v.source).filter(Boolean), voices: live.voices.map(v => [v.role, v.text]), choice: c.id, label: c.label, reason: String(act.reason || '').slice(0, 120), exception: !!c.exception, prior: live.old ? [live.old] : [], data: row || { playerId: c.playerId || null, fixtureId: c.fixtureId || null }, expires: live.expires };
    const done = Object.assign({}, db.done); done[live.id] = live.evidence;
    return { ok: true, id: task.id, db: next(db, { slots, done, tasks: trimTasks(db.tasks.concat(task)), receipts: stamp(db, act.requestId) }) };
  }
  // 직전 결정 되돌리기: 그 자리가 내가 쓴 그대로일 때만. 나중에 고쳤으면 세 값을 보여 준다.
  function undoDecision(db, id) {
    const t = db.tasks.find(x => x.id === id && x.kind === 'meeting' && x.state === 'draft'); if (!t) return hold('되돌릴 결정이 없어요.'); if (t.type !== 'lineup') return setState(db, id, ['draft'], 'cancelled');
    const now = db.slots.find(x => x.fixtureId === t.data.fixtureId && x.slot === t.data.slot); if (!now || now.origin !== id) return hold('그 뒤에 이 자리를 다시 바꿨어요. 직접 비교해 주세요.', { three: { before: (t.prior[0] || {}).playerId || null, mine: t.data.playerId, now: now ? now.playerId : null } });
    const slots = db.slots.filter(x => x !== now).concat(t.prior || []); if (duplicate(slots)) return hold('이전 선수가 다른 자리에 들어가 있어요.'); return setState(db, id, ['draft'], 'cancelled', { slots });
  }
  // 새 제한 · 결장이 확인되면 그 계획만 "다시 검토"로 돌린다. 60분 메모는 지운다.
  function sweep(db, s) {
    if (!deskOK(db, s) || s.phase !== 'desk' || s.fresh !== true || !dateOK(s.date)) return { db, hit: [] }; const hit = [], fx = {}; (s.fixtures || []).forEach(f => { fx[f.id] = f; });
    let slots = db.slots.map(x => { const f = fx[x.fixtureId]; if (!f) return x; const lim = s.limits && own(s.limits, x.playerId) ? s.limits[x.playerId] : null, bad = avail(byId(s, x.playerId), f).st === 'no'; if (bad && !x.stale || lim !== null && x.minutes !== null && x.minutes > lim) { hit.push(x.origin); return Object.assign({}, x, { minutes: lim !== null && x.minutes > lim ? null : x.minutes, stale: true }); } return x; });
    const late = db.tasks.filter(t => LIVE.includes(t.state) && (t.expires && t.expires < s.date || t.kind === 'scout' && t.data.until <= s.date)).map(t => t.id), old = x => x.fixtureId.slice(0, 10) < addDays(s.date, -30); const n0 = slots.length; slots = slots.filter(x => !(dateOK(x.fixtureId.slice(0, 10)) && old(x)));
    if (!hit.length && !late.length && slots.length === n0) return { db, hit: [] };
    return { hit, late, db: next(db, { slots, tasks: db.tasks.map(t => late.includes(t.id) ? Object.assign({}, t, { state: 'expired' }) : hit.includes(t.id) && t.state === 'draft' ? Object.assign({}, t, { stale: true }) : t) }) };
  }

  // ── 9.2 I · 감독 휴대폰 ────────────────────────────────────────────────
  const APPS = { staff: '스태프', player: '선수', agent: '에이전트', transfer: '이적', news: '뉴스', fans: '팬', schedule: '일정', album: '사진첩', personal: '일상' };
  const TYPE = { fact: 'FM 기록', advice: '직원 제안', story: '가상 연출' };
  const validMessage = m => !!m && own(APPS, m.channel) && str(m.id) && str(m.text) && m.text.length <= 500 && own(TYPE, m.type) && typeof m.required === 'boolean' && (!m.required || m.type === 'fact') && (m.type === 'story' || str(m.sourceId));
  // 내용이 바뀐 새 개정만 번호가 오른다. 같은 메시지를 다시 받아도 그대로다.
  function stampMessages(phone, list) {
    const rev = Object.assign({}, phone.rev); let moved = false; const out = (list || []).filter(validMessage).map(m => { const k = m.channel + '|' + m.id, h = hash([m.text, m.due || '', m.required]), o = rev[k]; if (!o || o.h !== h) { rev[k] = { h, n: o ? o.n + 1 : 1 }; moved = true; } return Object.assign({}, m, { revision: rev[k].n }); });
    const live = new Set(out.map(m => m.channel + '|' + m.id)); if (moved) { const ks = Object.keys(rev); if (ks.length > 400) ks.filter(k => !live.has(k)).slice(0, ks.length - 400).forEach(k => { delete rev[k]; }); }
    return { list: out, phone: moved ? Object.assign({}, phone, { rev }) : phone, moved };
  }
  function feed(scope, messages, phone, prefs, now) {
    const sk = scopeKey(scope), P = prefs || {}, rows = new Map(); if (!sk || !Array.isArray(messages)) return [];
    messages.forEach(m => {
      if (scopeKey(m && m.scope) !== sk || !validMessage(m) || !(Number.isSafeInteger(m.revision) && m.revision > 0)) return; if (m.type === 'story' && P.stories !== true) return;
      const key = m.channel + '|' + m.id, had = rows.get(key); if (had && had.revision >= m.revision) return; const tag = key + '|' + m.revision, unread = !(phone.read || []).includes(tag) && !(m.seen === true && !m.required);   // FM 에서 이미 읽은 것은 새 메시지로 세지 않는다
      const late = !!(m.due && now && m.due < now);
      rows.set(key, { key, stamp: tag, channel: m.channel, text: m.text, type: m.type, label: TYPE[m.type], source: m.sourceId || null, from: m.from || '', work: m.work || null, to: m.to || null, at: m.at || '', due: m.due || '', late, revision: m.revision, required: m.required, unread, notify: unread && !(phone.sent || []).includes(tag) && (m.required || !P.quiet) });
    });
    const tier = r => r.required ? 0 : r.due && now && r.due <= now ? 1 : r.to && r.to.act ? 2 : 3; return [...rows.values()].sort((a, b) => tier(a) - tier(b) || (b.at || '').localeCompare(a.at || '') || Number(b.unread) - Number(a.unread));
  }
  const cap = (L, n) => L.length > n ? L.slice(-n) : L;
  function readPhone(phone, tags) { const add = tags.filter(t => !phone.read.includes(t)); return add.length ? Object.assign({}, phone, { read: cap(phone.read.concat(add), 500) }) : phone; }
  function sentPhone(phone, tags) { const add = tags.filter(t => !(phone.sent || []).includes(t)); return add.length ? Object.assign({}, phone, { sent: cap((phone.sent || []).concat(add), 500) }) : phone; }

  // ── 8.0 E · 기록으로만 받는 기념 ───────────────────────────────────────
  function awards(s) {
    const out = [], add = (id, subject, at, title, evidence) => { if (dateOK(at) && str(evidence)) out.push({ key: JSON.stringify([policyKey(s.scope), id, subject]), id, subject, at, title, evidence }); }, Y = (s.youths || []).filter(x => x.homeGrown === true);
    const debut = Y.filter(x => dateOK(x.firstApp)).sort((a, b) => a.firstApp.localeCompare(b.firstApp))[0]; if (debut) add('youthDebut', 'first', debut.firstApp, '첫 유스 데뷔 · ' + debut.name, 'youth:' + debut.id + '@' + debut.firstApp);
    const L = Y.filter(x => dateOK(x.firstLeagueStart)).sort((a, b) => a.firstLeagueStart.localeCompare(b.firstLeagueStart)); if (L.length >= 3) add('youthThree', 'club', L[2].firstLeagueStart, '유스 3명 리그 첫 선발 · ' + L.slice(0, 3).map(x => x.name).join(', '), L.slice(0, 3).map(x => 'start:' + x.id + '@' + x.firstLeagueStart).join(' '));
    const pr = (s.promotions || []).filter(x => dateOK(x.at)).sort((a, b) => a.at.localeCompare(b.at))[0]; if (pr) add('promotion', 'first', pr.at, '첫 승격 · ' + (pr.name || ''), 'season:' + pr.at); return out;
  }
  function takeAwards(db, s) { const add = awards(s).filter(a => !db.awards.some(b => b.key === a.key)); return add.length && s.phase === 'desk' && s.fresh ? { db: next(db, { awards: db.awards.concat(add) }), add } : { db, add: [] }; }
  // 과거 날짜를 불러오면 그 뒤의 장식은 숨긴다(지우지 않는다).
  const shownAwards = (db, s) => db.awards.filter(a => a.at <= s.date);

  // ── 8.0 A · D / K · FM 조작 화면 규칙 ─────────────────────────────────
  // 허락과 잠금은 모드가 가진다. 여기는 단추 이름과 보여 줄 문장만 고른다.
  function nextAction(c, s) {
    if (s && s.phase === 'match') return { k: 'match', label: '경기 화면으로', note: '경기 중에는 기존 화면만 써요' }; if (!c || c.ok !== true) return { k: 'manual', label: 'FM으로 이동', note: '연결을 확인하지 못했어요. FM에서 직접 진행해 주세요' };
    if (c.busy) return { k: 'busy', label: '진행 확인 중', note: 'FM 응답을 기다리고 있어요' }; if (c.unconfirmed) return { k: 'resume', label: '다시 확인', note: '지난 요청의 결과를 확인하지 못했어요. 자동으로 다시 보내지 않아요' };
    if (c.phase === 'match') return { k: 'match', label: '경기 화면으로', note: '경기가 시작됐어요' }; if (c.phase === 'decision' || c.required) return { k: 'decide', label: '답변할 안건 보기', note: c.why || 'FM이 답을 기다려요' }; if (c.phase === 'lineup') return { k: 'lineup', label: '명단 확인', note: 'FM이 선발 명단을 기다려요' }; if (c.strange) return { k: 'manual', label: 'FM으로 이동', note: '야고비가 처음 보는 FM 단추예요. FM에서 한 번 눌러 주시면 이어져요' };
    const can = c.caps && c.caps.step, un = c.caps && c.caps.until; if (!(can && can.enabled) && un && un.enabled) return c.phase === 'ready' ? { k: 'until', label: '조건부 진행', note: '어디까지 갈지 고르고 시작해요' } : { k: 'wait', label: '상태 확인 중', note: 'FM 화면을 확인하고 있어요' };
    if (!can || !can.enabled) return { k: 'manual', label: 'FM으로 이동', note: can && can.verified ? '진행 조작이 꺼져 있어요. 켜면 여기서 바로 넘길 수 있어요' : '이 FM 버전의 진행 조작은 아직 확인 전이에요. FM에서 직접 진행해 주세요' };
    if (c.phase === 'ready' && c.page) return { k: 'step', label: '다음 화면', note: 'FM이 먼저 보여 줄 화면이 있어요. 누르면 그 화면으로 넘어가고 날짜는 그대로예요' };
    if (c.phase === 'ready' && c.mail) return { k: 'step', label: '다음 메시지', note: 'FM에 안 읽은 메시지가 있어요. 누르면 그 메시지를 먼저 열어요' };
    return c.phase === 'ready' ? { k: 'step', label: '진행', note: c.auto ? 'FM 자동 진행이 켜져 있어서 한 번 눌러도 며칠을 갈 수 있어요' : c.rolls ? '한 번만 보내도 FM이 스스로 더 넘어갈 수 있어요' : 'FM에 진행을 한 번만 보내요' } : { k: 'wait', label: '상태 확인 중', note: 'FM 화면을 확인하고 있어요' };
  }
  function keyAction(e, on) {   // 단축키: 야고비가 앞에 있고, 글 쓰는 중이 아닐 때만
    if (!on || !e || e.repeat || e.isComposing || e.keyCode === 229 || e.altKey || e.metaKey || e.typing || e.modal || e.onButton || e.focused === false) return null; if (e.key === 'Escape') return 'stop'; if (e.key !== ' ' && e.code !== 'Space') return null; return e.ctrlKey ? (e.shiftKey ? null : 'eve') : e.shiftKey ? 'until' : 'step';
  }
  function swapOK(v) {
    return !!v && v.page === 'lineup' && v.fresh === true && v.verified === true && v.optIn === true && v.focusOK === true && v.pending === false && v.modal === false && v.required === false && v.inMatch === false && str(v.session) && str(v.window) && str(v.fixtureId) && int(v.step) && str(v.tacticId) && v.starters && Object.keys(v.starters).length === 11 && Object.values(v.starters).every(str) && Array.isArray(v.bench) && v.bench.every(str) && new Set(Object.values(v.starters).concat(v.bench)).size === 11 + v.bench.length && Array.isArray(v.eligible);
  }
  function inspectChange(db, s, p, v, slot) {
    if (!db || !v || db.scope !== scopeKey(v.scope)) return hold('다른 커리어의 화면이에요.'); if (!swapOK(v)) return hold('FM 선발 화면과 연결 상태를 확인하지 못했어요.');
    const x = db.slots.find(q => q.fixtureId === v.fixtureId && q.slot === slot); if (!x || x.policy !== p.revision && !db.tasks.some(t => t.id === x.origin && t.policy === p.revision)) return hold('최신 초안이 아니에요. 다시 검토해 주세요.'); if (x.stale) return hold('이 자리는 다시 검토해야 해요.');
    if (!own(v.starters, slot)) return hold('지금 FM 전술에 없는 자리예요.'); if (v.starters[slot] === x.playerId) return hold('이미 같은 선수예요. 보낼 것이 없어요.', { same: true }); if (!v.bench.includes(x.playerId)) return hold('지금 벤치에 있는 선수만 바꿀 수 있어요.'); if (!v.eligible.includes(x.playerId)) return hold('출전 자격을 확인하지 못했어요.');
    return { ok: true, scope: db.scope, version: db.version, policy: p.revision, session: v.session, window: v.window, fixtureId: v.fixtureId, step: v.step, tacticId: v.tacticId, slot, from: v.starters[slot], to: x.playerId, before: { starters: Object.assign({}, v.starters), bench: v.bench.slice() }, extra: v.extra == null ? null : v.extra };
  }
  function stageSwap(db, s, p, v, proof, click) { const f = inspectChange(db, s, p, v, proof && proof.slot); if (!f.ok || !same(f, proof) || !click || click.explicit !== true || !str(click.ticket) || click.consumed !== false) return hold('화면이 바뀌었거나 확인이 빠졌어요. 보내지 않았어요.'); const st = Object.assign({}, f.before.starters); st[f.slot] = f.to; return { ok: true, ticket: click.ticket, proof: f, expected: { starters: st, bench: f.before.bench.map(x => x === f.to ? f.from : x) } }; }
  function reconcileSwap(v, staged) { const r = staged && staged.proof; if (!staged || !staged.ok || !r || !v || scopeKey(v.scope) !== r.scope || v.session !== r.session || v.window !== r.window || v.fixtureId !== r.fixtureId || v.ackTicket !== staged.ticket || !(v.step > r.step) || !v.starters || !Array.isArray(v.bench)) return 'UNCONFIRMED'; if (v.tacticId !== r.tacticId || (r.extra != null && !same(v.extra, r.extra))) return 'REVIEW'; const key = o => Object.keys(o).sort().map(k => [k, o[k]]), now = [key(v.starters), v.bench]; return same(now, [key(staged.expected.starters), staged.expected.bench]) ? 'VERIFIED_DRAFT' : same(now, [key(r.before.starters), r.before.bench]) ? 'UNCHANGED' : 'REVIEW'; }
  const SWAP_TEXT = { VERIFIED_DRAFT: '명단 편집 확인 · 제출 대기', UNCHANGED: '변경 미확인', REVIEW: '직접 확인 필요', UNCONFIRMED: '결과를 확인하지 못했어요' };

  // ── 저장 묶음(커리어 하나 = 키 하나, 한 번에 쓴다) ─────────────────────
  function newFile(save, date) { return { format: FORMAT, ver: 0, save, branch: { cur: 'b1', last: dateOK(date) ? date : null, list: [{ id: 'b1', from: dateOK(date) ? date : null }] }, policy: {}, desks: {}, prefs: {} }; }
  function openFile(raw, save, date) {
    if (raw == null) return { file: newFile(save, date), fresh: true }; if (typeof raw !== 'object' || !int(raw.format) || !raw.branch || !raw.desks || !raw.policy) return { file: newFile(save, date), broken: raw }; if (raw.format > FORMAT) return { file: raw, readOnly: true };
    if (raw.format < FORMAT) { const f = Object.assign(newFile(save, date), raw, { format: FORMAT, desks: {} }); Object.keys(raw.desks).forEach(k => { f.desks[k] = Object.assign({ format: FORMAT, scope: k, version: 0, tasks: [], slots: [], scen: [], receipts: [], inbox: {}, phone: { rev: {}, read: [], sent: [] }, awards: [], done: {} }, raw.desks[k], { format: FORMAT }); }); return { file: f, backup: raw }; }
    return { file: raw };
  }
  // 게임 날짜가 뒤로 가면 다른 세이브 분기일 수 있다. 사람이 고르기 전에는 아무것도 합치지 않는다.
  function branchCheck(file, date) { const l = file.branch.last; if (!dateOK(date)) return { st: 'unknown' }; if (l && date < l) return { st: 'back', from: l, to: date }; return { st: 'ok', moved: l !== date }; }
  function newBranch(file, date) { const n = 1 + Math.max(file.branch.seq || 0, file.branch.list.length, ...file.branch.list.map(x => +String(x.id).slice(1) || 0)), id = 'b' + n; return Object.assign({}, file, { branch: { cur: id, seq: n, last: date, list: file.branch.list.concat({ id, from: date, of: file.branch.cur }).slice(-20) } }); }
  function keepBranch(file, date) { return Object.assign({}, file, { branch: Object.assign({}, file.branch, { last: date }) }); }
  function deskOf(file, s) { const k = scopeKey(s.scope), d = file.desks[k]; return d && d.format === FORMAT && d.scope === k ? d : newDesk(s); }
  function bookOf(file, s) { const b = file.policy[policyKey(s.scope)]; return curPolicy(b) ? b : newPolicyBook(s.date); }
  // 저장 직전에 다른 창이 먼저 썼는지 본다. 다르면 아무것도 쓰지 않는다.
  function commitFile(latest, base, patch) {
    if (latest && latest.ver !== base.ver) return hold('다른 창에서 먼저 바뀌었어요. 다시 확인해 주세요.', { conflict: true }); const f = Object.assign({}, base, patch, { ver: base.ver + 1 }), ks = Object.keys(f.desks); if (ks.length > 8) { const keep = {}; ks.slice(-8).forEach(k => { keep[k] = f.desks[k]; }); f.desks = keep; } return { ok: true, file: f };
  }

  return { FORMAT, POS, NEAR, STAFF, KINDS, POLICY0, POLICY_LABEL, MEET, APPS, TYPE, TIER, COST, SWAP_TEXT, LIVE, hash, jos, md, dateOK, addDays, daysBetween, scopeKey, policyKey, validFields, validPolicy, newPolicyBook, curPolicy, previewPolicy, savePolicy, restorePolicy, ready, readyWhy, validIntent, parseOrder, modelProposal, avail, byId, scoutFilter, plan, newDesk, preview, approve, holdTask, resumeTask, cancelTask, refreshWatch, acceptWatch, draftOf, setSlot, copyCurrent, slotName, checkLineup, compareResult, guaranteed, compareScen, addScen, dropScen, mergeInbox, markInbox, convene, dueMeetings, decide, undoDecision, sweep, stampMessages, feed, readPhone, sentPhone, awards, takeAwards, shownAwards, nextAction, keyAction, swapOK, inspectChange, stageSwap, reconcileSwap, newFile, openFile, branchCheck, newBranch, keepBranch, deskOf, bookOf, commitFile, resting };
});
