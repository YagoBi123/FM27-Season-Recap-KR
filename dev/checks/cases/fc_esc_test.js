// 팬 채팅 · 이름 속 기호 (esc-once-v1, jacob's photo 12-22: "O&#39;Neill" in chat lines and gift lines).
// Every kind of chat line is made with names that carry an apostrophe, an ampersand, angle brackets and a quote; the markup of each
// line must show the name escaped exactly once: no code of a code (&amp;#39; &amp;amp; &amp;lt;) and no live tag from a name.
// usage: node fc_esc_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +process.argv[3] || 27488, RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'fe-')), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.6, start: 1, date: '2027-10-20', others: 1 }));
(async () => {
  const srv = cp.spawn('python3', [path.join(__dirname, '..', '..', 'perf', 'mock', 'srv.py'), String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = []; const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); }); await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 });
  await p.evaluate(() => Promise.all(['fcplus', 'fcsys', 'fcregs', 'fcstory', 'fclines', 'fcphase'].map(m => new Promise(r => { try { YG.loadMod(m, r); } catch (e) { r(); } setTimeout(r, 4000); }))));
  await p.waitForFunction(() => YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 30000 });
  const out = await p.evaluate(async () => {
    const F = YG.mods.fanchat, C = F._debug(), FC = F._fc(), BAD = ["O'Neill", 'A&B Smith', 'Mc<b>Kay', 'Li"u'], rows = [], sleep = ms => new Promise(r => setTimeout(r, ms));
    const bad = i => BAD[i % BAD.length], s = C.snap;
    const dress = () => { (s.men || []).forEach((m, i) => { if (m) m.name = 'X ' + bad(i); }); s.g = bad(0); s.a = bad(1); s.p = bad(2); s.pl = bad(3); s.ph = bad(0); s.scorerOK = true; if (s.best) s.best.name = 'X ' + bad(0); C.ctx.os = "St John's & Co"; Object.keys(FC.fans).forEach((n, i) => { FC.fans[n].fav = bad(i); }); };
    const take = tag => { C.q.forEach(j => { let h = ''; try { h = j.sys && j.x && j.x.raw ? String(j.tpl) : F._fill(String(j.tpl || ''), j.x || {}); } catch (e) { h = 'ERR ' + e; } rows.push([tag, h]); }); C.q = []; for (const w of C.roster) w.busy = 0; };
    dress();
    const SITS = ['kick', 'first', 'idle0', 'idleD', 'idleW', 'idleL', 'goal', 'conc', 'half', 'half2', 'sub', 'bigU', 'bigT', 'hiR', 'loR', 'late', 'yelU', 'yelT', 'redU', 'redT', 'ftW', 'ftD', 'ftL'];
    C.q = []; for (let r = 0; r < 3; r++) for (const sit of SITS) { dress(); s.min = 10 + r * 30; try { F._burst(sit, { g: bad(r), a: bad(r + 1), p: bad(r + 2), n: bad(r + 3) }, 8); } catch (e) { rows.push([sit, 'ERR ' + e]); } take(sit); }
    // the manager-and-fans book and the event helpers (say / gift)
    const A = F._sysApi(), w = C.roster.filter(x => !x.staff)[0];
    BAD.forEach(n => { A.say(w, n + ' 골 넣으면 쏜다', 0); A.don(w, 3000, n + ' 골 약속한 거 쏩니다', 0); }); take('sysApi');
    try { const D = YG.fcSys._day(); if (D) { D.kick = 0; D.at = 0; D.said = {}; } C.over = 0; s.min = 2; YG.fcSys.tick(C, FC, A); } catch (e) { rows.push(['fcSys', 'ERR ' + e]); } take('fcSys.kick');
    BAD.forEach(n => { try { const t = YG.fcSys.donText('ftW', C); if (t) rows.push(['donText', F._fill(t, {})]); } catch (e) { } });
    C.roster.filter(x => x.reg).forEach(x => { ['kick', 'goal', 'half', 'idleD'].forEach(sit => { try { const r = YG.fcRegs.line(sit, C, { g: FC.fans[x.nick].fav }, x, FC.fans[x.nick], false); if (r) { rows.push(['regs.' + sit, F._fill(r.t, {})]); if (r.re) rows.push(['regs.re', F._fill(r.re[0] + r.re[1], {})]); } } catch (e) { rows.push(['regs', 'ERR ' + e]); } }); });
    // let the real queue draw a while with these names, then read what is on screen and in the room
    dress(); C.over = 0; for (let r = 0; r < 4; r++) { dress(); s.min = 30 + r; try { F._burst('goal', { g: bad(r) }, 6); F._burst('idleW', {}, 4); } catch (e) { } C.q.forEach(j => { j.at = Date.now() + 300 + Math.random() * 2500; }); await sleep(3500); }
    (C.msgs || []).forEach(m => rows.push(['msg', String(m.html || '')])); (C.tick || []).forEach(t => rows.push(['tick', F._fill(String(t.text || ''), {})]));
    // A tooltip is markup kept inside an attribute (data-mctip): there the browser writes its '&' as '&amp;' once more, which is right and
    // not a name escaped twice (this row failed now and then, whenever a regular with a 최애 was on screen). Each tooltip is read as
    // the markup it becomes, and the card is read without them.
    const card = document.querySelector('.card.fc'), cl = card ? card.cloneNode(true) : null;
    if (cl) { [].forEach.call(cl.querySelectorAll('*'), e => { [].slice.call(e.attributes).forEach(at => { if (/[<&]/.test(at.value)) { rows.push([/tip$/.test(at.name) ? 'tip' : 'attr:' + at.name, at.value]); e.removeAttribute(at.name); } }); }); rows.push(['dom', cl.innerHTML]); }
    return rows;
  });
  const TWICE = /&amp;(?:#\d+|amp|lt|gt|quot);/, TAG = /<b>Kay/, ERR = /^ERR /;
  if (process.env.FE_DUMP) out.filter(r => TWICE.test(r[1])).forEach(r => { const re = /&amp;(?:#\d+|amp|lt|gt|quot);/g; let m; while ((m = re.exec(r[1]))) console.log('DUMP', r[0], JSON.stringify(r[1].slice(Math.max(0, m.index - 420), m.index + 120))); });
  const twice = out.filter(r => TWICE.test(r[1])), tag = out.filter(r => !/^attr:/.test(r[0]) && TAG.test(r[1]))   /* a plain attribute (a title) holds text, so '<' there is a letter */, err = out.filter(r => ERR.test(r[1]));
  const seen = out.filter(r => /O&#39;Neill|A&amp;B Smith|Mc&lt;b&gt;Kay/.test(r[1])).length, kinds = new Set(out.map(r => r[0])).size;
  const ok = (id, pass, msg) => { console.log((pass ? '✅ ' : '❌ ') + id + ' · ' + msg); return pass; };
  let all = true;
  all = ok('X1', twice.length === 0, '기호가 두 번 바뀐 줄 없음 ' + JSON.stringify(twice.slice(0, 4).map(r => [r[0], r[1].replace(/<[^>]+>/g, '').slice(0, 70)]))) && all;
  all = ok('X2', tag.length === 0, '이름 속 꺾쇠가 태그로 살아난 줄 없음 ' + JSON.stringify(tag.slice(0, 3).map(r => [r[0], r[1].slice(Math.max(0, r[1].indexOf('<b>Kay') - 160), r[1].indexOf('<b>Kay') + 30)]))) && all;
  all = ok('X3', seen >= 20 && kinds >= 20, '기호 든 이름이 실제로 나온 줄 ' + seen + '개 · 말 종류 ' + kinds + '가지 · 전체 ' + out.length + '줄') && all;
  all = ok('X4', err.length === 0 && errs.length === 0, '오류 없음 ' + JSON.stringify(err.slice(0, 2).concat(errs.slice(0, 2)))) && all;
  console.log(all ? 'OK fc-esc' : 'FAIL fc-esc'); await b.close(); srv.kill(); process.exit(all ? 0 : 1);
})();
