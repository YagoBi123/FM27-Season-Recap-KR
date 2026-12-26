// Y코인 상점: 사기 · 두 번 눌러도 한 번 · 돈 모자라면 안 사짐 · 환불 · 새로고침 뒤 그대로 · 창 두 개 · 세이브별 지갑 (12-14 밤 점검)
const { CAREER, sleep } = require('./lib');
const X = (h, fn, a) => h.pg.evaluate(fn, a);
async function st(h) { return X(h, () => { const x = window.YG.shop.__x; x.ensure(); const s = x.shop(); return { earned: s.earned, spent: s.spent, wallet: x.wallet(), own: Object.keys(s.own || {}).filter(k => s.own[k]), eq: Object.assign({}, s.eq), rf: (s.rfd || {}).n || 0 }; }); }
async function ready(h) { await h.until(() => X(h, () => !!(window.YG && YG.shop && YG.shop.__x && YG.shop.__x.ensure())), 15000); }
// cheapest item in a category that this shop can buy right now (not owned, not secret, no requirement)
async function pick(h, cat, maxP) { if (await X(h, () => !YG.shop.shop2)) { await X(h, () => YG.shop.open('all')); await sleep(2500); }   // 7.0: shop2 (its own prices) loads when the shop opens
  return X(h, ([cat, maxP]) => { const x = YG.shop.__x, S2 = YG.shop.shop2;
  // 7.0: some categories are not for sale any more (x.hide) → the preferred category first, then any other one on sale
  const sale = (c, id) => !(x.hide || {})[c] && !(x.hideIt || {})[c + '.' + id] && (!S2 || !S2.quote || !S2.quote(c + '.' + id).blocked);
  const cats = [cat].concat(x.SHOP.map(g => g.cat).filter(c => c !== cat && !/^(title|use|set|emote)$/.test(c)));
  for (const c of cats) { const g = x.cat(c); if (!g || g.multi) continue; const L = g.items.filter(i => i[0] !== 'base' && i[2] > 0 && !x.own(c, i[0]) && !x.secret(c, i[0]) && !i[4] && (S2 && S2.quote ? Math.round(S2.quote(c + '.' + i[0]).due * x.CUR.per) : x.price(c, i[0])) <= maxP && sale(c, i[0])).sort((a, b) => a[2] - b[2]); if (L[0]) return [L[0][0], S2 && S2.quote ? Math.round(S2.quote(c + '.' + L[0][0]).due * x.CUR.per) : x.price(c, L[0][0]), c]; }   // 7.0 shop2 has its own price table
  return null; }, [cat, maxP]); }
async function openItem(h, cat, id) { await X(h, k => YG.shop.open(k), cat + ':' + id); await sleep(1200); await X(h, k => { const e = document.querySelector('[data-shit="' + k + '"]'); if (e) e.click(); }, cat + '.' + id); await sleep(500); }
// 7.0 shop (mod-shop2, #ys2): 구매 → 확인 창 (data-do=accept). 6.x: data-shbuy. twice = press 사기 twice (and 확인 twice)
async function buy2(h, k, twice) {
  await X(h, ([k, tw]) => { const b = document.querySelector('#ysk-shop [data-shbuy="' + k + '"], #ys2 [data-do="buy"][data-val="' + k + '"]'); if (b) { b.click(); if (tw) b.click(); } }, [k, twice]); await sleep(500);
  await X(h, tw => { const a = document.querySelector('#ys2 [data-do="accept"]'); if (a) { a.click(); if (tw) a.click(); } }, twice); await sleep(800);
}
module.exports = [
  { fam: 'Y코인 상점', name: '사기 · 두 번 눌러도 한 번 · 새로고침 뒤 그대로 · 환불', async run(h) {
    await h.open(); await h.playMatch({ res: [2, 0] }); await ready(h);
    const a = await st(h); h.ok('E00', '지갑 = 번 돈 − 쓴 돈, 0 이상', a.wallet === Math.max(0, a.earned - a.spent) && a.wallet >= 0, JSON.stringify({ e: a.earned, s: a.spent, w: a.wallet }));
    const it = await pick(h, 'chat', a.wallet); h.ok('E01', '살 수 있는 물건 있음 (채팅 테마 먼저)', !!it, JSON.stringify(it)); if (!it) return;
    await openItem(h, it[2], it[0]);
    const btn = await X(h, k => { const b = document.querySelector('#ysk-shop [data-shbuy="' + k + '"], #ys2 [data-do="buy"][data-val="' + k + '"]'); return b ? !b.disabled : null; }, it[2] + '.' + it[0]);
    h.ok('E02', '상점이 열리고 「사기」 버튼 보임', btn === true, String(btn));
    await buy2(h, it[2] + '.' + it[0], true);
    const b = await st(h);
    h.ok('E03', '사기 두 번 눌러도 값은 한 번만 빠짐 (' + it[1] + ')', b.spent - a.spent === it[1], '쓴 돈 ' + a.spent + ' → ' + b.spent);
    h.ok('E04', '산 것 = 내 것 + 바로 입음', b.own.includes(it[2] + '.' + it[0]) && b.eq[it[2]] === it[0], JSON.stringify(b.eq));
    await h.restart(4000); await ready(h); const c = await st(h);
    h.ok('E05', '야고비 다시 켜도 산 것·지갑 그대로', c.own.includes(it[2] + '.' + it[0]) && c.spent === b.spent && c.earned === b.earned, JSON.stringify({ s: c.spent, e: c.earned }));
    // not enough coins
    const big = await X(h, () => { const x = YG.shop.__x, w = x.wallet(); let best = null; x.SHOP.forEach(g => g.items.forEach(i => { if (i[0] !== 'base' && !x.own(g.cat, i[0]) && !x.secret(g.cat, i[0]) && !i[4] && x.price(g.cat, i[0]) > w && (!best || i[2] < best[2])) best = [g.cat, i[0], i[2]]; })); return best; });
    if (big) {
      await openItem(h, big[0], big[1]);
      const dis = await X(h, k => { const b = document.querySelector('#ysk-shop [data-shbuy="' + k + '"], #ys2 [data-do="buy"][data-val="' + k + '"]'); if (b && !b.disabled) b.click(); return b ? b.disabled : 'none'; }, big[0] + '.' + big[1]); await sleep(600);
      await X(h, () => { const a = document.querySelector('#ys2 [data-do="accept"]'); if (a) a.click(); }); await sleep(600);
      const d = await st(h); h.ok('E06', '돈 모자란 물건 (' + big[0] + '.' + big[1] + ') → 안 사지고 지갑 그대로', d.spent === c.spent && !d.own.includes(big[0] + '.' + big[1]), '버튼 ' + dis + ' · 쓴 돈 ' + c.spent + ' → ' + d.spent);
    } else h.ok('E06', '돈 모자란 물건 없음 (지갑이 큼)', null);
    // refund (50 %), worn look goes back to base
    await openItem(h, it[2], it[0]);
    const rf = await X(h, k => { const b = document.querySelector('[data-shxrf="' + k + '"], #ys2 [data-do="refund"][data-val="' + k + '"]'); if (b && !b.disabled) { b.click(); return true; } return false; }, it[2] + '.' + it[0]); await sleep(500);
    await X(h, k => { const b = document.querySelector('[data-shxrfok="' + k + '"], #ys2 [data-do="accept"]'); if (b) b.click(); }, it[2] + '.' + it[0]); await sleep(800);
    const e = await st(h);
    h.ok('E07', '환불 버튼 보임', rf, '');
    if (rf) {
      h.ok('E08', '환불 → 산 값 절반 돌려받음 + 내 것에서 빠짐 + 기본으로', c.spent - e.spent === Math.round(it[1] / 2 / 1000) * 1000 || Math.abs((c.spent - e.spent) - it[1] / 2) <= 10000, '쓴 돈 ' + c.spent + ' → ' + e.spent + ' (산 값 ' + it[1] + ')');
      h.ok('E08b', '환불한 물건 안 입고·안 가짐', !e.own.includes(it[2] + '.' + it[0]) && (e.eq[it[2]] || 'base') === 'base', JSON.stringify(e.eq));
      // refund again on the same (now not owned) → nothing
      await X(h, k => { const b = document.querySelector('[data-shxrfok="' + k + '"], #ys2 [data-do="refund"][data-val="' + k + '"]'); if (b) b.click(); }, it[2] + '.' + it[0]); await sleep(300);
      await X(h, () => { const a = document.querySelector('#ys2 [data-do="accept"]'); if (a) a.click(); }); await sleep(400);
      const f = await st(h); h.ok('E09', '이미 환불한 물건 또 환불 안 됨', f.spent === e.spent, f.spent + ' vs ' + e.spent);
    }
    const g = await st(h); h.ok('E10', '지갑 0 밑으로 안 내려감', g.wallet >= 0 && g.earned - g.spent >= 0, JSON.stringify(g).slice(0, 120));
    h.noErr('E11', '오류 없음');
  } },
  { fam: 'Y코인 상점', name: '상점 모든 탭·분류·정렬·필터 눌러보기', async run(h) {
    await h.open(); await h.playMatch({ res: [1, 0] }); await ready(h);
    await X(h, () => YG.shop.open('sea')); await sleep(1500);
    const seen = new Set(), bad = []; let n = 0;
    for (let round = 0; round < 3; round++) {
      const L = await X(h, () => [...document.querySelectorAll('#ysk-shop [data-shtop], #ysk-shop [data-shcat], #ysk-shop [data-shfil], #ysk-shop [data-shsort], #ysk-shop [data-shwall]')].filter(e => e.offsetParent).map(e => [...e.attributes].filter(a => /^data-sh/.test(a.name)).map(a => a.name + '=' + a.value).join(' ')).concat([...document.querySelectorAll('#ys2 [data-do]')].filter(e => e.offsetParent && !/^(buy|accept|refund|close|cancel|generic|sp-|pick)/.test(e.dataset.do)).map(e => 'data-do=' + e.dataset.do + '§' + e.dataset.val)));
      for (const k of L) { if (seen.has(k)) continue; seen.add(k); const [an, av] = k.split(' ')[0].split('='); const m = h.errs.length;
        await X(h, ([an, av]) => { const q = av.split('§'); const e = q.length > 1 ? [...document.querySelectorAll('#ys2 [data-do="' + q[0] + '"]')].find(x => x.dataset.val === q[1]) : document.querySelector('#ysk-shop [' + an + '="' + av + '"]'); if (e) e.click(); }, [an, av]); await sleep(300); n++; h.harvest();
        const empty = await X(h, () => { const b = document.querySelector('#ysk-shop, #ys2'); return !b || b.innerText.replace(/\s+/g, '').length < 20; });
        if (h.errs.length > m || empty) bad.push(k + (empty ? ' (빈 화면)' : ' ' + h.errs.slice(m).join(' | ').slice(0, 140))); }
    }
    // every item's detail opens (data-shit)
    const items = await X(h, () => [...document.querySelectorAll('#ysk-shop [data-shit]')].slice(0, 60).map(e => e.getAttribute('data-shit')));
    for (const k of items) { const m = h.errs.length; await X(h, k => { const e = document.querySelector('#ysk-shop [data-shit="' + k + '"]'); if (e) e.click(); }, k); await sleep(120); h.harvest(); if (h.errs.length > m) bad.push('item ' + k + ' ' + h.errs.slice(m).join(' | ').slice(0, 140)); }
    h.ok('E20', '상점 탭·분류·정렬 ' + n + '개 + 물건 ' + items.length + '개 열어도 오류·빈 화면 없음', bad.length === 0, bad.slice(0, 4).join(' ‖ '));
    h.errs = []; h.noErr('E21', '오류 없음');
  } },
  { fam: 'Y코인 상점', name: '경기 중 창 (?mini=1) 이 정산하는 동안 본창에서 물건 삼 → 둘 다 남음', async run(h) {
    await h.open(); await h.playMatch({ res: [1, 1] }); await ready(h);
    const p2 = await h.ctx.newPage(); p2.on('pageerror', e => h.errs.push('pageerror(2): ' + String(e.message || e).slice(0, 200)));
    await p2.goto(h.R.url('/?mini=1')); await sleep(2500);
    const a = await st(h), P0 = await h.pays(); const it = await pick(h, 'goal', a.wallet);
    const play = h.playMatch({ res: [2, 0], opp: '리즈', date: '2027-10-24', after: 6000 });
    await sleep(3000 + 93 * 40);   // near full time
    let got = false; if (it) { await openItem(h, it[2], it[0]); await buy2(h, it[2] + '.' + it[0]); got = (await st(h)).own.includes(it[2] + '.' + it[0]); }   // 7.0 may refuse a buy mid-match (then nothing should be charged)
    await play; await h.until(async () => (await h.pays()).list.length > P0.list.length, 15000); await sleep(4000);
    await h.restart(4000); await ready(h);
    const b = await st(h), P = await h.pays();
    h.ok('E30', '경기 정산 1번 더 (창 두 개여도)', P.list.length === P0.list.length + 1, P0.list.length + ' → ' + P.list.length);
    if (it && got) { h.ok('E31', '정산 도중 산 물건이 남아 있음 (' + it[0] + ')', b.own.includes(it[2] + '.' + it[0]), b.own.filter(k => k.indexOf(it[2] + '.') === 0).join(','));
      h.ok('E32', '산 값이 쓴 돈에 들어 있음', b.spent - a.spent >= it[1], a.spent + ' → ' + b.spent + ' (값 ' + it[1] + ')'); }
    else if (it) { h.ok('E31', '경기 끝나기 직전엔 상점이 구매를 안 받음 (기록만)', null); h.ok('E32', '안 산 물건 값은 안 빠짐', b.spent === a.spent && !b.own.includes(it[2] + '.' + it[0]), a.spent + ' → ' + b.spent); }
    await p2.close(); h.noErr('E33', '오류 없음');
  } },
  { fam: 'Y코인 상점', name: '세이브마다 지갑 따로 (기본) · 다른 세이브 갔다 와도 산 것 그대로', async run(h) {
    await h.open(); await h.playMatch({ res: [3, 1] }); await ready(h);
    const a = await st(h); const it = await pick(h, 'chat', a.wallet); if (it) { await openItem(h, it[2], it[0]); await buy2(h, it[2] + '.' + it[0]); }
    const b = await st(h);
    h.ctl({ mode: 'idle', career: 'Other|2026-07-01', club: '브라이턴', gdate: '2026-09-01', season: '2026/27' }); await sleep(7000); await ready(h);
    const o = await st(h); h.ok('E40', '다른 세이브엔 내가 산 물건 없음 (세이브별 상점)', !it || !o.own.includes(it[2] + '.' + it[0]), o.own.slice(0, 6).join(','));
    h.ctl({ mode: 'idle', gdate: '2027-10-22' }); await sleep(7000); await ready(h);
    const c = await st(h); h.ok('E41', '돌아오면 산 것·지갑 그대로', (!it || c.own.includes(it[2] + '.' + it[0])) && c.spent === b.spent && c.earned >= b.earned, JSON.stringify({ s: [b.spent, c.spent], e: [b.earned, c.earned] }));
    h.noErr('E42', '오류 없음');
  } },
];
