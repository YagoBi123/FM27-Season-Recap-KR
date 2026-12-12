// 야고비 v5 → v6 기록 이사 시험 (jacob 12-05 "v6 넘어갈 때 기록 안전").
// One browser profile (same as one PC), one address, the build behind it swapped like a real update:
//   A  v5 (old build): real-shaped store goes in, every save is opened once, other saves go to the 세이브 창고 → "what the user sees in v5"
//   B  v6 (new build): open every save again → nothing lost, coins = v5 + the refunds the shop 8 rules promise, nothing counted twice
//   C  v6 '예전 메뉴로' (the top button) → same records
//   D  back to v5 (rollback / 되돌리기) → still nothing lost, the v6 refunds stay
//   E  v6 again → no second refund, nothing duplicated
// usage: node mig_test.js <old live dir> <new live dir> <out dir> [--store v5-store.json.gz] [--live live.json] [--port 27191]
// Without --store a synthetic store is made with the old build itself (gate/CI without the private fixture).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const zlib = require('zlib'); const cp = require('child_process');
const A = process.argv.slice(2); const opt = (n, d) => { const i = A.indexOf(n); return i >= 0 ? A[i + 1] : d; };
const [OLD, NEW, OUT] = A.filter((x, i) => !x.startsWith('--') && !(i > 0 && A[i - 1].startsWith('--')));
const WATCH = opt('--watch', '^yagobi\\.(track|cards|yachc|matches)\\.');
const PORT = +opt('--port', 27191), STORE = opt('--store', ''), LIVE = opt('--live', ''), QUICK = A.includes('--quick');
const R = path.resolve(__dirname, '../../..'), SRV = path.join(R, 'dev/perf/mock/srv.py');
fs.mkdirSync(OUT, { recursive: true }); const RUN = path.join(OUT, 'run'); fs.mkdirSync(RUN, { recursive: true });
const PROF = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ygmig-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOG = []; const log = s => { LOG.push(s); console.log(s); };
const RES = []; const check = (ph, name, ok, info) => { RES.push({ ph, name, ok: !!ok, info: info || '' }); log((ok ? '  ✅ ' : '  ❌ ') + ph + ' · ' + name + (info ? ' — ' + info : '')); };
const TB = Date.now();   // the data version only goes up (a version going down is how 야고비 knows FM restarted)
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', bump: Math.round((Date.now() - TB) / 100) }, o)));

// ── the saves a real user has (names from the anonymized fixture; the synthetic store uses the same ones) ──
const ST = '|잉글랜드 - 2026년/7월/13일';
const SAVES = [
  { k: 'A', career: '"테스트 A "' + ST, club: '버밍엄', gdate: '2027-08-31', season: '2027/28', note: '지금 하는 세이브 (경기 기록 · 카드 · 코인 많음)' },
  { k: 'A-v03', career: '"테스트 A (v03)"' + ST, club: '버밍엄', gdate: '2027-08-31', season: '2027/28', note: "같은 커리어를 '다른 이름으로 저장'" },
  { k: 'A-norwich', career: '"테스트 A "' + ST, club: '노리치 시티', gdate: '2026-08-02', season: '2026/27', note: '같은 감독 이름 · 같은 시작일, 다른 클럽의 새 커리어 (5.25.4 cid-club)' },
  { k: 'B', career: '"테스트 B"' + ST, club: '브라이턴', note: '다른 세이브' },
  { k: 'C', career: '"TEST C "' + ST, club: '찰턴', note: '창고에 있던 세이브' },
  { k: 'C-v03', career: '"TEST C (v03)"' + ST, club: '찰턴', note: '창고에 있던 세이브의 다른 이름 저장본' },
  { k: 'P', career: '"테스트 P"' + ST, club: '레이턴 오리엔트', season: '2028/29', gdate: '2029-05-20', note: '오래된 세이브 (지난 시즌 기록)' },
];
if (opt('--only', '')) { const on = opt('--only').split(','); for (let i = SAVES.length - 1; i >= 0; i--) if (!on.includes(SAVES[i].k)) SAVES.splice(i, 1); }   // debugging one save
const BASE = LIVE ? JSON.parse(fs.readFileSync(LIVE, 'utf8')) : null;

let srv = null;
async function serve(dir) {
  if (srv) { srv.kill(); await sleep(400); }
  srv = cp.spawn('python3', [SRV, String(PORT), dir, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, LIVE ? { MOCK_LIVE: LIVE } : {}) });
  for (let i = 0; i < 40; i++) { try { const r = await fetch('http://127.0.0.1:' + PORT + '/api/version'); if (r.ok) return; } catch (e) { } await sleep(250); }
  throw new Error('mock server did not start');
}

// ── what the user can see of one save: every key of that save (desk), measured; the wallet; the warehouse ──
const SNAP = String(function () {
  var YG = window.YG, d = YG && YG.state && YG.state.data; if (!d) return { err: 'no data' };
  var id = String(d.career || ''), out = { id: id, raw: String(d.careerRaw || ''), club: d.club, fam: {}, wallet: null };
  function part(k, x) { for (var i = k.indexOf(x); i > 0; i = k.indexOf(x, i + 1)) { var a = k.charAt(i - 1), z = k.charAt(i + x.length); if ((a === '.' || a === '|') && (z === '' || z === '|' || z === '.')) return true; } return false; }
  function meas(v, k) { var o; try { o = JSON.parse(v); } catch (e) { return 1; }
    if (/^yagobi\.track\./.test(k) && o && typeof o === 'object') return (o.hist || []).length + (o.cur ? 1 : 0);   // track: log (last 30) and this week's missions roll over by design; the season history is the record
    if (/^yagobi\.cards\./.test(k) && o && o.seen) return Object.keys(o.seen).length + (o.list || []).length;   // unopened packs (o.packs) turn into cards: not a loss if (Array.isArray(o)) return o.length; if (!o || typeof o !== 'object') return 1;
    var n = 0; for (var k in o) n += Array.isArray(o[k]) ? o[k].length : 1; return n; }
  for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('yagobi.') || !part(k, id)) continue; var sig = k.split(id).join('<ID>'); out.fam[sig] = meas(localStorage.getItem(k), k); if (window.__DUMP && window.__DUMP.test(sig)) (out.vals = out.vals || {})[sig] = localStorage.getItem(k); }
  try { var yc = JSON.parse(localStorage.getItem('yagobi.yachc.' + id) || 'null'); if (yc) out.yachc = Object.keys(yc).sort(); } catch (e) { }
  try { var X = YG.shop && YG.shop.__x, s = X && X.shop(); if (s) out.wallet = { bal: s.earned - s.spent, earned: s.earned, spent: s.spent, own: Object.keys(s.own || {}).sort(), cards: (s.cards || []).length, ach: Object.keys((s.ach && s.ach.got) || {}).length, v8m: s.v8m || null, ret1: s.ret1 || null, retCats: X.retire ? Object.keys(X.retire) : [], v8q: s.v8q || null }; } catch (e) { out.wallet = { err: String(e) }; }
  return out;
});
// every record anywhere: localStorage + the 세이브 창고 (yagobi-park) + report charts (yagobi/mdet)
const UNIV = String(function () {
  return new Promise(function (res) {
    var o = { ls: {}, park: {}, mdet: 0 };
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!k.indexOf('yagobi.')) o.ls[k] = localStorage.getItem(k).length; }
    var rq = indexedDB.open('yagobi-park', 1); rq.onupgradeneeded = function () { try { rq.result.createObjectStore('save'); } catch (e) { } };
    rq.onerror = function () { res(o); };
    rq.onsuccess = function () { var db = rq.result; try { var cu = db.transaction('save', 'readonly').objectStore('save').openCursor(); cu.onsuccess = function () { var c = cu.result; if (c) { var it = (c.value && c.value.items) || {}; for (var k in it) o.park[k] = { len: it[k].length, at: String(c.key) }; c['continue'](); } else { db.close();
      var r2 = indexedDB.open('yagobi', 1); r2.onerror = function () { res(o); }; r2.onsuccess = function () { var d2 = r2.result; try { var q = d2.transaction('mdet', 'readonly').objectStore('mdet').count(); q.onsuccess = function () { o.mdet = q.result; d2.close(); res(o); }; q.onerror = function () { res(o); }; } catch (e) { res(o); } }; } }; cu.onerror = function () { res(o); }; } catch (e) { res(o); } };
  });
});

let ctx, pg, ERR = [];
async function open() {
  if (ctx) await ctx.close();
  ctx = await chromium.launchPersistentContext(PROF, { viewport: { width: 1600, height: 1000 } });
  if (WATCH) await ctx.addInitScript(re => { var R = new RegExp(re), o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { try { if (this === window.localStorage && R.test(k)) { var a = (this.getItem(k) || '').length; if (String(v).length < a * 0.9) console.log('[shrink] ' + k.slice(0, 40) + ' ' + a + '->' + String(v).length + ' ' + new Error().stack.split('\n').slice(2, 9).join(' < ')); } } catch (e) { } return o.call(this, k, v); }; }, WATCH);   // who makes a key smaller (stacks in shrink.log)
  pg = ctx.pages()[0] || await ctx.newPage();
  pg.on('console', m => { const t = m.text(); if (t.startsWith('[shrink]')) { LOG.push(t); fs.appendFileSync(path.join(OUT, 'shrink.log'), t + '\n'); } });
  pg.on('pageerror', e => ERR.push(String(e.message || e).slice(0, 200)));
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Network.clearBrowserCache'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });   // the swapped build, not the cached one
  await pg.goto('http://127.0.0.1:' + PORT + '/');
}
async function waitSave(sv, ms) {
  const t0 = Date.now(); let last = '';
  while (Date.now() - t0 < (ms || 25000)) {
    const st = await pg.evaluate(() => { var d = window.YG && YG.state && YG.state.data; var ov = document.querySelector('#overlay'); return d ? (d.careerRaw || d.career) + '§' + d.club + '§' + (ov && !ov.hidden && ov.offsetParent ? ov.textContent.slice(0, 40) : '') : ''; }).catch(() => '');
    const [car, club, ovt] = st.split('§');
    if (car && club === sv.club && (car === sv.career || car.startsWith(sv.career)) && !/창고|꺼내/.test(ovt || '')) { if (st === last) return true; last = st; }
    await sleep(700);
  }
  return false;
}
async function visit(sv) {
  const b = BASE || {}; ctl({ career: sv.career, club: sv.club, season: sv.season || b.season || '2026/27', gdate: sv.gdate || b.gameDate || '2027-05-03' });
  const ok = await waitSave(sv); await sleep(QUICK ? 1500 : 3500);
  // shop 8 (6.0.1) settles each save's shop on its 10 s tick; run it now so the snapshot sees it (old builds: no such module)
  await pg.evaluate(() => new Promise(r => { var to = setTimeout(r, 6000); try { YG.loadMod('fanchat', function () { YG.loadMod('shopx', function () { YG.loadMod('shop8', function () { try { var m = YG.mods.shop8; if (m && m.tick) m.tick(true); } catch (e) { } clearTimeout(to); r(); }); }); }); } catch (e) { r(); } })).catch(() => { });
  if (opt('--dump', '')) await pg.evaluate(r => { window.__DUMP = new RegExp(r); }, opt('--dump'));
  const s = await pg.evaluate('(' + SNAP + ')()'); s.loaded = ok; return s;
}
async function parkNow() { await pg.evaluate(() => new Promise(r => { try { YG.loadMod('park', function () { var m = YG.mods.park; if (!m) return r(); m.park(YG.state.data, function () { r(); }); }); } catch (e) { r(); } setTimeout(r, 15000); })); }
async function fanchat() { await pg.evaluate(() => new Promise(r => { try { YG.loadMod('fanchat', function () { setTimeout(r, 500); }); } catch (e) { r(); } setTimeout(r, 8000); })); }

// ── Phase A helpers: the store goes in, plus the shop items v8 retires / merges / turns into earned titles ──
async function seed() {
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  if (STORE) {
    const S = JSON.parse(zlib.gunzipSync(fs.readFileSync(STORE)).toString('utf8'));
    await pg.evaluate(S => { localStorage.clear(); for (const k in S) try { localStorage.setItem(k, S[k]); } catch (e) { } }, S);
    log('store: ' + Object.keys(S).length + ' keys from ' + path.basename(STORE));
  }
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
}
// owned items that 6.0.1 changes: a retired kind (pitch/sb/boost), both halves of a twin (sbst+goal), a bought record title
async function addOwned() {
  await fanchat();
  return pg.evaluate(() => {
    var X = YG.shop && YG.shop.__x, s = X && X.shop(); if (!s) return { err: 'no shop' };
    var pick = function (c, id) { var g = X.cat(c); if (!g) return null; var it = id ? X.item(c, id) : g.items.filter(function (x) { return x[0] !== 'base' && x[2] > 0; })[0]; return it ? [c + '.' + it[0], it[2]] : null; };
    var add = [pick('pitch'), pick('sb'), pick('boost'), pick('sbst', 'flame'), pick('goal', 'fire'), pick('title', 'king'), pick('cframe')].filter(Boolean);
    s.paid = s.paid || {}; var cost = 0; add.forEach(function (x) { if (s.own[x[0]]) return; s.own[x[0]] = 1; s.paid[x[0]] = [x[1], Date.now()]; s.spent += x[1]; cost += x[1]; });
    s.earned += cost;   // the coins they had paid with (balance unchanged by seeding)
    s.rev = Date.now(); X.save();
    return { added: add, cost: cost };
  });
}

function cmpFam(ph, sv, base, now) {
  const lost = [];
  for (const sig in base.fam) { const a = base.fam[sig], b = now.fam[sig]; if (b == null) lost.push(sig.replace('yagobi.', '') + ' (' + a + '→없음)'); else if (b < a) lost.push(sig.replace('yagobi.', '') + ' (' + a + '→' + b + ')'); }
  check(ph, sv.k + ' 기록 (' + Object.keys(base.fam).length + '종류)', !lost.length, lost.length ? '줄어듦/사라짐: ' + lost.slice(0, 6).join(', ') + (lost.length > 6 ? ' …+' + (lost.length - 6) : '') : 'v5 ' + Object.keys(base.fam).length + ' → 지금 ' + Object.keys(now.fam).length + ' 종류');
}
function cmpUniv(ph, base, now) {
  const where = k => now.ls[k] != null ? 'ls' : now.park[k] ? 'park' : null; const lost = [];
  for (const k in base.ls) if (!where(k)) lost.push(k);
  for (const k in base.park) if (!where(k)) lost.push(k + ' (창고)');
  check(ph, '전체 기록 키 (책상 ' + Object.keys(base.ls).length + ' + 창고 ' + Object.keys(base.park).length + ')', !lost.length, lost.length ? lost.length + '개 사라짐: ' + lost.slice(0, 5).join(', ') : '하나도 안 사라짐');
  check(ph, '경기 그래프 (IndexedDB)', now.mdet >= base.mdet, base.mdet + ' → ' + now.mdet);
}

(async () => {
  const T0 = Date.now(); const out = { saves: SAVES.map(s => s.k), phases: {} };
  // ─ A: v5 ─
  log('A) v5 (' + OLD + ')'); await serve(OLD); ctl({ career: SAVES[0].career, club: SAVES[0].club, gdate: SAVES[0].gdate, season: SAVES[0].season }); await open(); await seed(); await waitSave(SAVES[0]); await sleep(4000);
  const own = await addOwned(); log('  산 아이템 추가: ' + JSON.stringify(own));
  const v5 = {}; for (const sv of SAVES) { v5[sv.k] = await visit(sv); log('  v5 ' + sv.k + ': id=' + v5[sv.k].id + ' · ' + Object.keys(v5[sv.k].fam).length + ' 종류 · 지갑 ' + (v5[sv.k].wallet && v5[sv.k].wallet.bal)); }
  // the first save once more after the others: what v5 itself does on save switches is the baseline (a v5 shrink is reported, not blamed on 6)
  const a2 = await visit(SAVES[0]); { const sh = Object.keys(v5[SAVES[0].k].fam).filter(g => (a2.fam[g] == null ? -1 : a2.fam[g]) < v5[SAVES[0].k].fam[g]); if (sh.length) log('  ⚠️ v5에서도: 세이브를 오간 뒤 ' + SAVES[0].k + ' 줄어듦 ' + sh.map(g => g.replace('yagobi.', '') + ' ' + v5[SAVES[0].k].fam[g] + '→' + a2.fam[g]).join(', ')); RES.push({ ph: 'A v5', name: '세이브를 오간 뒤 ' + SAVES[0].k + ' (참고)', ok: true, info: sh.length ? '⚠️ v5에서도 줄어듦: ' + sh.join(', ') : '그대로' }); v5[SAVES[0].k] = a2; }
  await parkNow(); await sleep(1500);
  const U5 = await pg.evaluate('(' + UNIV + ')()'); log('  v5 전체: 책상 ' + Object.keys(U5.ls).length + ' · 창고 ' + Object.keys(U5.park).length + ' · 그래프 ' + U5.mdet);
  out.phases.A = { v5, U5, err: ERR.splice(0) };

  // expected refunds (shop 8 rules): GOAL half of an owned twin + bought record titles. Retired kinds wait for the user's choice.
  const exp = {}; for (const sv of SAVES) { const w = v5[sv.k].wallet; if (!w || !w.own) continue; exp[sv.k] = null; }
  const runPhase = async (ph, dir, label, v6on) => {
    log(ph + ') ' + label); await serve(dir); await open();
    if (v6on === false) { await waitSave(SAVES[0]); const b = await pg.waitForSelector('#v6tg', { state: 'attached', timeout: 15000 })   /* fm-chip-v1 ②: in 6 the button lives in the ⋯ menu (hidden until opened) */.catch(() => null); check(ph + ' 예전 메뉴', "위쪽 '예전 메뉴로' 버튼", !!b, b ? await b.textContent() : '없음'); if (b) await pg.evaluate(() => document.querySelector('#v6tg').click()); await sleep(800); await pg.reload(); }
    const now = {}; for (const sv of SAVES) now[sv.k] = await visit(sv);
    const a2 = await visit(SAVES[0]); { const sh = Object.keys(now[SAVES[0].k].fam).filter(g => (a2.fam[g] == null ? -1 : a2.fam[g]) < now[SAVES[0].k].fam[g]); check(ph, '세이브를 오간 뒤 ' + SAVES[0].k + ' 그대로', !sh.length, sh.map(g => g.replace('yagobi.', '') + ' ' + now[SAVES[0].k].fam[g] + '→' + a2.fam[g]).join(', ')); }
    await parkNow(); await sleep(1500);
    const U = await pg.evaluate('(' + UNIV + ')()'); const v6flag = await pg.evaluate(() => localStorage.getItem('yagobi.v6'));
    return { now, U, v6flag, err: ERR.splice(0) };
  };
  const B = await runPhase('B', NEW, 'v6 (' + NEW + ')');
  for (const sv of SAVES) cmpFam('B v6', sv, v5[sv.k], B.now[sv.k]);
  cmpUniv('B v6', U5, B.U);
  // a build without the shop 8 rules (6.0.0) pays no refunds: only demand them when shop 8 is in (its v8m marker shows up on any save)
  const HAS_V8 = SAVES.some(sv => B.now[sv.k] && B.now[sv.k].wallet && B.now[sv.k].wallet.v8m);
  // wallet: v6 = v5 + refund, refund exactly the logged amount and only for the items the rules name
  for (const sv of SAVES) {
    const a = v5[sv.k].wallet, b = B.now[sv.k].wallet; if (!a || !b || a.err || b.err) { check('B v6', sv.k + ' 지갑', false, JSON.stringify(a || b)); continue; }
    // shop-retire-v1: kinds that show nowhere in 6 are refunded in full once (s.ret1) and leave the wardrobe; anything else must stay
    const RC = b.retCats || [], back = (b.v8m ? b.v8m.back : 0) + (b.ret1 ? b.ret1.v : 0), ownLost = a.own.filter(k => b.own.indexOf(k) < 0 && RC.indexOf(k.split('.')[0]) < 0);
    if (RC.length) { const gone = a.own.filter(k => RC.indexOf(k.split('.')[0]) >= 0 && !/\.base$/.test(k)); check('B v6', sv.k + ' 정리한 꾸미기 ' + gone.length + '개 환불 기록', !gone.length || (b.ret1 && b.ret1.n === gone.length && b.own.every(k => RC.indexOf(k.split('.')[0]) < 0)), b.ret1 ? b.ret1.n + '개 · ' + b.ret1.v : '기록 없음'); }
    let want = 0; const pw = (own && own.added) || []; const price = k => { const x = pw.find(p => p[0] === k); return x ? x[1] : 0; };
    if (sv.k === 'A' || sv.k === 'A-v03') { if (a.own.includes('sbst.flame') && a.own.includes('goal.fire')) want += price('goal.fire'); if (a.own.includes('title.king')) want += price('title.king'); }
    check('B v6', sv.k + ' 지갑 ' + a.bal + ' → ' + b.bal, b.spent === a.spent - back && b.earned >= a.earned && ownLost.length === 0 && (want === 0 || back === want || !HAS_V8), '환불 ' + back + (want ? ' (규칙대로면 ' + want + ')' : '') + (ownLost.length ? ' · 사라진 아이템 ' + ownLost.join(',') : '') + (b.v8q && Object.keys(b.v8q).length ? ' · 돌려받기 고를 것 ' + Object.keys(b.v8q).length + '개' : ''));
  }
  check('B v6', 'v6 기본으로 켜짐', B.v6flag !== '0', 'yagobi.v6=' + B.v6flag);
  check('B v6', '화면 오류 0', !B.err.length, B.err.slice(0, 3).join(' | '));
  out.phases.B = B;

  const C = await runPhase('C', NEW, "v6 '예전 메뉴로'", false);
  check('C 예전 메뉴', 'yagobi.v6 = 0', C.v6flag === '0', String(C.v6flag));
  for (const sv of SAVES) cmpFam('C 예전 메뉴', sv, B.now[sv.k], C.now[sv.k]);
  for (const sv of SAVES) { const a = B.now[sv.k].wallet, b = C.now[sv.k].wallet; check('C 예전 메뉴', sv.k + ' 지갑 그대로', a && b && a.spent === b.spent && b.earned >= a.earned && a.own.every(k => b.own.includes(k)), (a && a.bal) + ' → ' + (b && b.bal)); }
  cmpUniv('C 예전 메뉴', B.U, C.U); check('C 예전 메뉴', '화면 오류 0', !C.err.length, C.err.slice(0, 3).join(' | '));
  out.phases.C = C;
  await pg.evaluate(() => localStorage.setItem('yagobi.v6', '1'));

  const D = await runPhase('D', OLD, 'v5로 되돌리기');
  for (const sv of SAVES) cmpFam('D v5 되돌림', sv, v5[sv.k], D.now[sv.k]);
  for (const sv of SAVES) { const a = B.now[sv.k].wallet, b = D.now[sv.k].wallet; check('D v5 되돌림', sv.k + ' 지갑 (v6 환불 유지)', a && b && b.spent === a.spent && b.earned >= a.earned && a.own.every(k => b.own.includes(k)), (a && a.bal) + ' → ' + (b && b.bal) + ' · 쓴 돈 ' + (a && a.spent) + ' → ' + (b && b.spent)); }
  cmpUniv('D v5 되돌림', U5, D.U); check('D v5 되돌림', '화면 오류 0', !D.err.length, D.err.slice(0, 3).join(' | '));
  out.phases.D = D;

  const E = await runPhase('E', NEW, 'v6 다시');
  for (const sv of SAVES) cmpFam('E v6 다시', sv, B.now[sv.k], E.now[sv.k]);
  for (const sv of SAVES) { const a = B.now[sv.k].wallet, b = E.now[sv.k].wallet; check('E v6 다시', sv.k + ' 지갑 (두 번 환불 없음 · 새로 딴 칭호만 늘 수 있음)', a && b && b.spent === a.spent && b.earned >= a.earned && a.own.every(k => b.own.indexOf(k) >= 0) && b.own.filter(k => a.own.indexOf(k) < 0).every(k => /^title\./.test(k)) && JSON.stringify(a.v8m) === JSON.stringify(b.v8m), (a && a.bal) + ' → ' + (b && b.bal) + ' · 쓴 돈 ' + (a && a.spent) + ' → ' + (b && b.spent)); }
  for (const sv of SAVES) { const a = B.now[sv.k], b = E.now[sv.k]; check('E v6 다시', sv.k + ' 같은 기록 id', a.id === b.id, a.id + ' / ' + b.id); }
  cmpUniv('E v6 다시', B.U, E.U); check('E v6 다시', '화면 오류 0', !E.err.length, E.err.slice(0, 3).join(' | '));
  out.phases.E = E;

  if (srv) srv.kill(); await ctx.close();
  const fail = RES.filter(r => !r.ok);
  out.results = RES; fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(out, null, 1));
  const md = ['# 야고비 v5 → v6 기록 이사 시험', '', '- 기준(v5): `' + OLD + '`', '- 새 버전(v6): `' + NEW + '`', '- 저장소: ' + (STORE ? path.basename(STORE) + ' (실제 PC 모양, 익명)' : '합성'), '- 걸린 시간: ' + Math.round((Date.now() - T0) / 1000) + 's', '',
    '**결과: ' + (fail.length ? '❌ ' + fail.length + '개 실패' : '✅ 전부 통과') + '** (' + RES.length + '개 점검)', '', '| 단계 | 점검 | 결과 | 내용 |', '|---|---|---|---|']
    .concat(RES.map(r => '| ' + r.ph + ' | ' + r.name + ' | ' + (r.ok ? '✅' : '❌') + ' | ' + String(r.info).replace(/\|/g, '/') + ' |'))
    .concat(['', '## 세이브', ''].concat(SAVES.map(s => '- **' + s.k + '**: ' + s.note + ' — v5 id `' + v5[s.k].id + '` → v6 id `' + B.now[s.k].id + '`')));
  fs.writeFileSync(path.join(OUT, 'report.md'), md.join('\n') + '\n');
  log('\n' + (fail.length ? '❌ ' + fail.length + '/' + RES.length + ' 실패' : '✅ ' + RES.length + '개 통과') + ' → ' + path.join(OUT, 'report.md'));
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); try { srv && srv.kill(); } catch (x) { } process.exit(2); });
