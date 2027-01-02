// 경우의 수 점검 (cases) — shared helpers. One mock server for the whole run, a fresh browser context (empty store)
// per scenario, so cases never leak into each other. A scenario drives the mock FM through a timeline (ctl.json) and
// checks what 야고비 kept (localStorage), showed (DOM) and threw (page errors + the app's own error log).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOISE = /favicon|net::ERR_|Failed to load resource|ERR_ABORTED|ResizeObserver loop/;
const APPERR = /\bError\b|TypeError|ReferenceError|RangeError|SyntaxError|is not a function|Cannot read|undefined is not|exception/i;
const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const CAREER = 'Test|2026-07-01';

class Run {
  constructor(live, port) { this.live = live; this.port = port; this.run = fs.mkdtempSync(path.join(os.tmpdir(), 'ygcases-')); this.bump = 1; }
  async start() {
    this.ctl({ mode: 'idle' });
    this.srv = cp.spawn('python3', [SRV, String(this.port), this.live, this.run], { stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { try { if ((await fetch(this.url('/api/version'))).ok) break; } catch (e) { } await sleep(250); }
    this.browser = await chromium.launch();
  }
  async stop() { try { await this.browser.close(); } catch (e) { } try { this.srv.kill(); } catch (e) { } }
  url(p) { return 'http://127.0.0.1:' + this.port + (p || '/'); }
  // every ctl write bumps the data version, so the app re-reads /api/live right away (as when FM's day changes)
  ctl(o) { this.cur = Object.assign({ mode: 'idle' }, o, { bump: this.bump++ }); fs.writeFileSync(path.join(this.run, 'ctl.json'), JSON.stringify(this.cur)); }
  applog() { try { return fs.readFileSync(path.join(this.run, 'applog.txt'), 'utf8'); } catch (e) { return ''; } }
  clearLog() { fs.writeFileSync(path.join(this.run, 'applog.txt'), ''); }
}

// one scenario's handle
class H {
  constructor(R, sc) { this.R = R; this.sc = sc; this.res = []; this.errs = []; this.hist = {}; }
  async open(opts) {
    opts = opts || {};
    this.R.clearLog();
    if (!this.ctx) {
      this.ctx = await this.R.browser.newContext({ viewport: opts.viewport || { width: 1600, height: 1000 } });
      const seed = Object.assign({ 'yagobi.whatsnew': '9.9.9', 'yagobi.v6.tour': '1' }, opts.seed || {});
      await this.ctx.addInitScript('if(!localStorage.getItem("yagobi.__seed")){var S=' + JSON.stringify(seed) + ';for(var k in S)try{localStorage.setItem(k,S[k])}catch(e){};localStorage.setItem("yagobi.__seed","1")}');
    }
    this.pg = await this.ctx.newPage();
    this.pg.on('pageerror', e => this.errs.push('pageerror: ' + String(e.message || e).split('\n')[0].slice(0, 220)));
    this.pg.on('console', m => { if (m.type() === 'error' && !NOISE.test(m.text())) this.errs.push('console: ' + m.text().slice(0, 220)); });
    await this.pg.goto(this.R.url('/'));
    await sleep(opts.boot || 3500);
    return this.pg;
  }
  // 야고비 restart (window closed and opened again, same store)
  async restart(ms) { try { await this.pg.close(); } catch (e) { } await sleep(300); return this.open({ boot: ms || 3500 }); }
  async close() { this.harvest(); try { await this.ctx.close(); } catch (e) { } }
  harvest() { const L = this.R.applog().split('\n').filter(l => APPERR.test(l)).map(l => 'applog: ' + l.slice(0, 220)); this.errs.push(...L); this.R.clearLog(); }
  // srv 'dpatch' = deep merge. FM's recent results follow what this career played (h.hist); a date earlier than the last
  // result (an older save loaded) drops the later results, as FM does.
  ctl(o) {
    o = Object.assign({}, o); if (o.patch) { o.dpatch = o.patch; delete o.patch; }
    const H = this.hist[o.career || CAREER] = this.hist[o.career || CAREER] || [], gd = o.gdate || (o.mode === 'live' ? o.date : null);
    if (gd && !o.res) for (let i = H.length - 1; i >= 0; i--) if (H[i].date > gd) H.splice(i, 1);
    if (o.res) { const dt = o.date || '2027-10-20'; for (let i = H.length - 1; i >= 0; i--) if (H[i].date >= dt) H.splice(i, 1); H.unshift({ date: dt, opp: o.opp || '밀월', gf: o.res[0], ga: o.res[1], comp: o.comp, away: o.away }); }
    if (H.length && !o.nohist) o.hist = H.slice(0, 6);
    this.R.ctl(o);
  }
  wait(ms) { return sleep(ms); }
  async until(fn, ms) { const t = Date.now(); let v; while (Date.now() - t < (ms || 12000)) { v = await fn(); if (v) return v; await sleep(500); } return v; }
  async ls(prefix) { return this.pg.evaluate(p => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!p || k.indexOf(p) === 0) o[k] = localStorage.getItem(k); } return o; }, prefix || ''); }
  // 7.0 (records-v1): matches/cards/fanclub/… live in IndexedDB behind the app's loadJson → read through it when the app has it
  async lsj(key, dflt) { const v = await this.pg.evaluate(k => { try { if (window.YG && typeof YG.loadJson === 'function') { const o = YG.loadJson(k, null); if (o != null) return JSON.stringify(o); } } catch (e) { } return localStorage.getItem(k); }, key); try { return v == null ? dflt : JSON.parse(v); } catch (e) { return dflt; } }
  async data() { return this.pg.evaluate(() => window.YG && YG.state && YG.state.data ? { career: YG.state.data.career, club: YG.state.data.club, season: YG.state.data.season, gameDate: YG.state.data.gameDate } : null); }
  async text(sel) { return this.pg.evaluate(s => { const e = document.querySelector(s || 'body'); return e ? e.innerText : ''; }, sel); }
  // reports filed for a career
  async reports(career) { const m = await this.lsj('yagobi.matches.' + (career || CAREER), { list: [] }); return (m && m.list) || []; }
  async shop(career) { const f = await this.lsj('yagobi.fanclub.' + (career || CAREER), {}); return (f && f.shop) || {}; }
  // Y코인 per-match payments, whatever the economy mode. Old (≤5.25.5): one sh.log line per match. Season pot (QUIET, 5.25.x
  // later): each match adds base+rb+gk to sh.pot[season] and marks fanclub.paid[matchId]; no log line until the season ends.
  // list = one entry per paid match {id, opp, sc}; pot = sum of sh.pot; lastAmt = what the last match put in the pot.
  async pays(career) {
    const f = await this.lsj('yagobi.fanclub.' + (career || CAREER), {}) || {}, sh = f.shop || {};
    if (sh.pot) {
      const club = sh.last && sh.last.club, pot = Object.values(sh.pot).reduce((a, x) => a + (+x || 0), 0);
      const list = Object.keys(f.paid || {}).map(id => { const q = id.split('|'); return { id, opp: q.slice(1).find(x => x !== club) || q[2], sc: sh.last && sh.last.id === id ? sh.last.sc : '' }; });
      return { quiet: true, list, pot, last: sh.last, lastAmt: sh.last ? (sh.last.base || 0) + (sh.last.rb || 0) + (sh.last.gk || 0) : 0 };
    }
    return { quiet: false, list: (sh.log || []).filter(x => !x.pot && x.opp), pot: 0, last: sh.last, lastAmt: 0 };
  }
  // season-pot mode: the pot must equal the sum of what each paid match put in (a match paid twice shows up here)
  // the pot takes a share of each match's pay (1.0 at first, later ECON_K 1.35 × 0.5 ≈ 0.68); a match paid twice doubles it, so
  // the ratio pot / sum of matches must stay one share: 0.25–1.05 (a double would be ≥ 1.3)
  async potIs(id, title, amts) { const P = await this.pays(); if (!P.quiet) return; const want = amts.reduce((a, x) => a + x, 0), r = want ? P.pot / want : 0; this.ok(id, title, r >= 0.25 && r <= 1.05, 'pot ' + P.pot + ' · 경기별 ' + amts.join('+') + ' · 비율 ' + r.toFixed(2)); }
  async cards(career) { const c = await this.lsj('yagobi.cards.' + (career || CAREER), { list: [] }); return (c && c.list) || []; }
  // play one live match through to full time, then the result shows up in FM's recent results.
  // o: { res:[gf,ga] (our goals first), away, comp, ev, opp, date, rpatch, lpatch, mpatch, patch, career, club, season, speed, after }
  async playMatch(o) {
    o = o || {}; const res = o.res || [2, 1];
    const ev = o.ev || [].concat(Array.from({ length: res[0] }, (_, i) => [8 + i * 11, 'us']), Array.from({ length: res[1] }, (_, i) => [14 + i * 13, 'them'])).sort((a, b) => a[0] - b[0]);
    const base = { career: o.career, club: o.club, season: o.season, gdate: o.gdate, dpatch: o.patch, opp: o.opp || '밀월', date: o.date || '2027-10-20', away: o.away, comp: o.comp, ev };
    const n0 = (await this.reports(o.career)).length;
    this.ctl(Object.assign({}, base, { mode: 'live', t0: Date.now() / 1000, speed: o.speed || 0.04, start: 0, mpatch: o.mpatch }));
    await sleep(((93 + 12) * (o.speed || 0.04) + 2) * 1000);
    this.ctl(Object.assign({}, base, { mode: 'idle', res, rpatch: o.rpatch, lpatch: o.lpatch }));
    for (let i = 0; i < 24; i++) { await sleep(500); if ((await this.reports(o.career)).length > n0 && i > 5) break; }
    await sleep(o.after || 2500);
  }
  // open every menu screen once; returns the views that threw
  async sweep(tag) {
    const before = this.errs.length;
    const views = await this.pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-view]')].map(e => e.dataset.view))]);
    const bad = [];
    for (const v of views) {
      const n = this.errs.length;
      await this.pg.evaluate(v => { const e = document.querySelector('[data-view="' + v + '"]'); if (e) e.click(); }, v);
      await sleep(350);
      if (this.errs.length > n) bad.push(v);
    }
    this.harvest();
    return { views: views.length, bad, errs: this.errs.slice(before) };
  }
  // a popup count snapshot (several full-screen overlays at once breaks the popup rule)
  async overlays() { return this.pg.evaluate(() => [...document.querySelectorAll('.celebrate:not(.out), #ysk-settle, .modal.on, .tw-ov, .pn-ov, .diag-ov, .ht-ov')].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 200 && r.height > 150 && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05; }).map(e => (e.id || e.className.split(' ')[0]) + '「' + e.innerText.replace(/\s+/g, ' ').slice(0, 60) + '」')); }
  ok(id, title, cond, note) { this.res.push({ fam: this.sc.fam, id, title, ok: cond === null ? null : !!cond, note: note == null ? '' : String(note).slice(0, 300) }); }
  // a case with a known, already-scheduled fix: shown as ⏳ (not a gate failure) while it fails, ✅ once fixed
  known(id, title, cond, note, ref) { this.ok(id, title, cond, note); const r = this.res[this.res.length - 1]; if (r.ok === false) r.known = ref; }
  noErr(id, title) { this.harvest(); const e = [...new Set(this.errs)]; this.ok(id, title, e.length === 0, e.slice(0, 3).join(' | ')); this.errs = []; }
}

module.exports = { Run, H, sleep, CAREER };
