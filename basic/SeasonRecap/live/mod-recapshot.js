/* rec-shot-v1 (jacob 12-24 "난 이 테마를 저장한건데"): a saved recap picture is the look on screen, not a frame of its own.
   A hidden page of a fixed width draws the chapter with the look's own file, so the picture is the same on every monitor, and that page is
   copied into one picture. A look needs nothing for this; RV_LOOKS can add shot = css only for the picture, vh = the window height it is drawn for. */
(function () {
  'use strict';
  window.YG.mods.recapshot = function (T) {
    const LAND = 1600, PORT = 900, K = 1.2, pics = new Map(); let F = null, faces = {};
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const dataUrl = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(b); });

    // ── the hidden page
    function close() { sheets = null; if (F) { F.el.remove(); F = null; } }
    function open(look, vw, vh) {
      if (F && F.look === look && F.vw === vw) return F;
      if (F) { F.el.remove(); F = null; }
      const el = document.createElement('iframe'); el.setAttribute('aria-hidden', 'true'); el.tabIndex = -1;
      el.style.cssText = 'position:fixed;left:-9999px;top:0;border:0;pointer-events:none;width:' + vw + 'px;height:' + vh + 'px';
      document.body.appendChild(el);
      const w = el.contentWindow, d = w.document, f = F = { el, w, d, look, vw, vh, busy: 0, again: false, kit: null, css: '' };
      d.open(); d.write('<!DOCTYPE html><html><head><style></style></head><body><main id="main"><section id="view-review" class="view on"></section></main></body></html>'); d.close();
      const html = document.documentElement, body = document.body;
      for (const a of html.attributes) d.documentElement.setAttribute(a.name, a.value);
      for (const a of body.attributes) d.body.setAttribute(a.name, a.value);
      T.looks.forEach(l => l.body && d.body.classList.toggle(l.body, l === look)); d.body.classList.add('da-open');
      f.v = d.getElementById('view-review'); if (vw === PORT) f.v.classList.add('sh-port'); [d.body, f.v.parentElement].forEach(e => { e.style.setProperty('min-height', '0', 'important'); e.style.setProperty('height', 'auto', 'important'); });
      if (look.id === 'now') f.v.classList.add('da-focus');
      // nothing moves in a picture, and what a look still has to read is counted, so the picture waits for it
      const mm = w.matchMedia.bind(w), get = w.fetch.bind(w); w.matchMedia = q => /reduced-motion:\s*reduce/.test(q) ? { matches: true } : mm(q);
      w.fetch = (...a) => { f.busy++; return get(...a).finally(() => setTimeout(() => f.busy--, 30)); };
      w.YG = { mods: {}, mvpLine: window.YG.mvpLine, mvpPos: window.YG.mvpPos, mvpKind: window.YG.mvpKind, mvpStats: window.YG.mvpStats };
      return f;
    }
    function script(f, name) {
      if (f.w.YG.mods[name]) return Promise.resolve();
      return new Promise((r, j) => { const s = f.d.createElement('script'); s.src = '/mod-' + name + '.js?b=' + encodeURIComponent(T.tag); s.onload = () => r(); s.onerror = () => j(new Error('mod ' + name)); f.d.head.appendChild(s); });
    }
    async function kitOf(f) {
      if (!f.look.mod || f.kit) return;
      const H = T.tools(() => { f.again = true; });
      H.state = Object.create(H.state);   // what a page notes for itself stays in the hidden page
      H.load = (name, done, bad) => { f.busy++; script(f, name).then(() => done && done(), () => bad && bad()).finally(() => setTimeout(() => f.busy--, 30)); };
      if (/^season(wiki|series|night|wave|zoom|half|guess)$/.test(f.look.mod)) await script(f, 'seasonplus');   // these share one file
      if (/^season(half|guess)$/.test(f.look.mod)) await script(f, 'seasonzoom');
      await script(f, f.look.mod); f.kit = f.w.YG.mods[f.look.mod](H);
    }

    async function deepOf(f) {   // the look's own page is drawn by one shared file (mod-seasondeep.js)
      if (f.deep) return f.deep; const H = T.tools(() => { f.again = true; }); H.state = Object.create(H.state); H.load = () => { }; H.hold = p => { f.busy++; p.finally(() => setTimeout(() => f.busy--, 60)); };
      for (const m of ['seasondata', 'seasonsum', 'seasondeep']) await script(f, m); H.data = f.w.YG.mods.seasondata(H); H.sum = f.w.YG.mods.seasonsum(H); return f.deep = f.w.YG.mods.seasondeep(H);
    }

    async function growOf(f) {   // 선수 성장, one file for every look (mod-seasongrow.js); drawn with the figures as they stand on the screen
      if (f.grow) return f.grow; const H = T.tools(() => { f.again = true; }); H.load = () => { };
      for (const m of ['seasondata', 'seasonsum', 'seasongrow']) await script(f, m); H.data = f.w.YG.mods.seasondata(H); H.sum = f.w.YG.mods.seasonsum(H); return f.grow = f.w.YG.mods.seasongrow(H);
    }

    async function awardOf(f) {   // the ceremony (mod-awards.js), every award open
      if (f.award) return f.award; const H = T.tools(() => { f.again = true; }); H.load = () => { };
      for (const m of ['seasondata', 'seasonsum', 'seasongrow', 'seasondeep', 'awardart', 'awards']) await script(f, m); H.data = f.w.YG.mods.seasondata(H); H.sum = f.w.YG.mods.seasonsum(H); H.grow = f.w.YG.mods.seasongrow(H); H.deeper = f.w.YG.mods.seasondeep(H); return f.award = f.w.YG.mods.awards(H);
    }

    async function funOf(f, key) {   // 올해의 팀, 티어표, 감독 카드 (mod-seasonfun.js), as they stand on the screen
      const k = key === 'honours' ? 'mgr' : 'team'; if (f.fun) return f.fun(k); const H = T.tools(() => { f.again = true; }); H.load = () => { };
      for (const m of ['seasondata', 'seasonsum', 'seasongrow', 'seasondeep', 'mgrcard', 'seasonfun']) await script(f, m); H.data = f.w.YG.mods.seasondata(H); H.sum = f.w.YG.mods.seasonsum(H); H.grow = f.w.YG.mods.seasongrow(H); H.deeper = f.w.YG.mods.seasondeep(H);
      const F = f.w.YG.mods.seasonfun(H); f.funCss = F.css; f.fun = k => ({ page: (S, look, info, w) => F.page(S, look, info, w, k), run: (v, look) => F.run(v, look) }); return f.fun(k);
    }

    async function sceneOf(f, turn) {   // the picture a chapter opens with (mod-seasonscene.js), or the one beside it (mod-seasonturn.js), as pressed on the screen
      if (!f.scene) { const H = T.tools(() => { f.again = true; }); H.load = () => { }; for (const m of ['seasondata', 'seasonsum', 'seasondeep', 'seasonscene']) await script(f, m); H.data = f.w.YG.mods.seasondata(H); H.sum = f.w.YG.mods.seasonsum(H); H.deeper = f.w.YG.mods.seasondeep(H); f.scene = f.w.YG.mods.seasonscene(H); f.sceneH = H; }
      if (turn && !f.turn) { await script(f, 'seasonturn'); f.turn = f.w.YG.mods.seasonturn(f.sceneH, f.scene); } return turn ? f.turn : f.scene;
    }

    // ── only the rules this page uses, with the window's own size already filled in
    const px = f => s => s.replace(/"data:[^"]*"|(-?[\d.]+)[dsl]?v(h|w|min|max)\b/g, (m, n, u) => !u ? m : +(n * ({ h: f.vh, w: f.vw, min: Math.min(f.vh, f.vw), max: Math.max(f.vh, f.vw) })[u] / 100).toFixed(2) + 'px');
    // read from the sheets' own text: the browser's copy of a rule loses a shorthand with var() in it (the letters filled with a gradient went missing)
    let sheets = null; const TOK = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)"']*\)|[{};]/g;
    function parse(t) {
      const out = []; t = t.replace(/\/\*[\s\S]*?\*\//g, ''); let from = 0, deep = 0, head = '', open = 0, m; TOK.lastIndex = 0;
      while ((m = TOK.exec(t))) {
        if (m[0] === '{') { if (!deep++) { head = t.slice(from, m.index).trim(); open = m.index + 1; } }
        else if (m[0] === '}') { if (deep && !--deep) { out.push([head, t.slice(open, m.index)]); from = m.index + 1; } else if (!deep) from = m.index + 1; }
        else if (m[0] === ';' && !deep) from = m.index + 1;
      }
      return out.map(r => /^@(media|supports)/.test(r[0]) ? [r[0], parse(r[1])] : r);
    }
    async function readSheets(f) {
      if (!sheets) {
        sheets = [];
        for (const q of document.styleSheets) { if (q.disabled) continue; const n = q.ownerNode; let t = ''; try { t = n?.localName === 'style' && n.textContent || q.href && await (await fetch(q.href)).text() || ''; } catch (e) { } if (!t.trim()) try { t = [...q.cssRules].map(r => r.cssText).join('\n'); } catch (e) { } sheets.push({ id: n?.id || '', on: q.media.mediaText, L: parse(t) }); }
      }
      if (f.deep && !sheets.some(q => q.id === 'rvLookCss-deep')) sheets.push({ id: 'rvLookCss-deep', on: '', L: parse(f.deep.css) });
      for (const k of ['decide', 'ask', 'careerrecap']) if (f[k] && !sheets.some(q => q.id === 'rvLookCss-' + k)) sheets.push({ id: 'rvLookCss-' + k, on: '', L: parse(f[k].css) });
      if (f.grow && !sheets.some(q => q.id === 'rvLookCss-grow')) sheets.push({ id: 'rvLookCss-grow', on: '', L: parse(f.grow.css) });
      if (f.award && !sheets.some(q => q.id === 'rvLookCss-award')) sheets.push({ id: 'rvLookCss-award', on: '', L: parse(f.award.css) });
      if (f.funCss && !sheets.some(q => q.id === 'rvLookCss-fun')) sheets.push({ id: 'rvLookCss-fun', on: '', L: parse(f.funCss) });
      for (const k of ['scene', 'turn']) if (f[k] && !sheets.some(q => q.id === 'rvLookCss-' + k)) sheets.push({ id: 'rvLookCss-' + k, on: '', L: parse(f[k].css) });
      if (f.kit?.css && !sheets.some(q => q.id === 'rvLookCss-' + f.look.id)) sheets.push({ id: 'rvLookCss-' + f.look.id, on: '', L: parse(f.kit.css) });
    }
    function rulesOf(f, extra) {
      const has = new Set(), out = [], font = []; for (const e of f.d.querySelectorAll('*')) { if (e.id) has.add('#' + e.id); e.classList.forEach(c => has.add('.' + c)); }
      const plain = s => { let o, t = s; do { o = t; t = t.replace(/\([^()]*\)/g, ''); } while (t !== o); return t; };
      const used = s => {
        if (!plain(s).split(',').some(p => (p.replace(/\[[^\]]*\]/g, '').replace(/::?[\w-]+/g, '').match(/[.#][\w-]+/g) || []).every(x => has.has(x)))) return false;
        const q = s.replace(/::[\w-]+(\([^)]*\))?|:(before|after|first-line|first-letter)\b/g, '').replace(/(^|[,(>+~]\s*)(?=$|[,)])/g, '$1*');
        try { return !!f.d.querySelector(q); } catch (e) { return true; }
      };
      const walk = L => { for (const [h, b] of L) {
        if (h[0] !== '@') { if (used(h)) out.push(h + '{' + b + '}'); }
        else if (h.startsWith('@font-face')) font.push(b);
        else if (h.startsWith('@media')) { if (f.w.matchMedia(h.slice(6)).matches) walk(b); }
        else if (h.startsWith('@supports')) { if (CSS.supports(h.slice(9).trim())) walk(b); }
        else if (/^@(container|layer)/.test(h)) out.push(h + '{' + b + '}');
      } };
      sheets.forEach(q => { if (!q.on || f.w.matchMedia(q.on).matches) walk(q.L); });
      const css = out.join('\n'); return font.filter(b => css.includes((/font-family:\s*["']?([^"';]+)/.exec(b) || [, '\n\n'])[1].trim())).map(b => '@font-face{' + b + '}').join('\n') + '\n' + css + '\n' + extra;
    }

    // big-pic-v1: a page names the pictures it lies on (data-mga); each is a sheet of its own, read here so that a saved picture has them too
    async function artOf(f) {
      const L = new Set([...f.v.querySelectorAll('[data-mga]')].flatMap(e => e.dataset.mga.split(' ')));
      await Promise.all([...L].filter(n => !sheets.some(q => q.id === 'mga-' + n)).map(async n => { try { const r = await fetch('/v6-art-' + n + '.css?b=' + encodeURIComponent(T.tag)); if (r.ok) sheets.push({ id: 'mga-' + n, on: '', L: parse(await r.text()) }); } catch (e) { } }));
    }

    // ── one chapter, laid out and at rest
    const REST = '*,*::before,*::after{animation:none!important;transition:none!important;content-visibility:visible!important;caret-color:transparent}html,body{margin:0!important;height:auto!important;min-height:0!important;overflow:hidden!important}#main{padding:0!important;margin:0!important;display:block!important}' +
      '[data-yb-share],.do-link{display:none!important}#view-review{position:relative!important;height:auto!important;min-height:0!important;max-height:none!important}.sh-foot{display:flex;justify-content:space-between;align-items:center;gap:24px;font:600 15px/1.3 YgLatin,"Malgun Gothic",sans-serif;opacity:.78;position:relative;z-index:3}.sh-foot b{font-weight:800}.sh-foot{box-sizing:border-box;width:100%;margin:0 auto;padding:14px 24px 18px}body #view-review>.yg-extras{left:0!important}body:not(.da-focus) #view-review>.cr8{box-sizing:border-box!important;left:0!important;width:100%!important;padding-inline:28px!important}';
    function added(key) {
      const list=[];
      if(key==='table')list.push('realhist','recq','onematch');
      if(key==='table')list.push('receipt','bigwin');
      if(key==='players')list.push('goalart','clubgoal');
      if(key==='players')list.push('recq','posfight');
      if(key==='club')list.push('fcwords','clubgoal');
      if(key==='club')list.push('fcawards','clip642');
      if(key==='players')list.push('goal3d');
      if(key==='market')list.push('yearmoves');
      return list;
    }
    async function draw(S, key, title, look, shape) {
      const extras=window.YG.reviewFinal(S)&&!look.solo?added(key):[];
      await Promise.all(extras.map(n=>window.YG.mods[n]||new Promise(ok=>window.YG.loadMod(n,ok,ok))));
      if(key==='club' && extras.length && window.YG.mods.fcawards) await window.YG.mods.fcawards.hydrate(S);
      if(key==='players' && window.YG.mods.goalart) {
        if(!window.YG.mods.clubgoal) await new Promise(ok=>window.YG.loadMod('clubgoal',ok,ok));
        await window.YG.mods.goalart.hydrate(S).catch(()=>{});
      }
      const port = shape === 'port', vw = port ? PORT : LAND, vh = port ? 1125 : look.vh || 900, f = open(look, vw, vh); await kitOf(f); const deep = key === 'careerrecap' || key === 'decide' || key === 'ask' ? (f[key] ||= await T.own(key)) : key === 'deep' ? await deepOf(f) : key === 'grow' ? await growOf(f) : T.fun(S, key) ? await funOf(f, key) : key === 'honours' && T.show(S) ? await awardOf(f) : null;
      const turn = !deep && T.turn(S, key), top = !deep && (turn || T.scene(S, key)) ? (await sceneOf(f, turn)).draw(S, key, look.id) : null, both = top && !turn && T.open(key); await readSheets(f);
      if (look.id === 'now') { f.v.classList.toggle('da-focus', !deep); f.d.body.classList.toggle('dq-now', !!deep && key === 'deep'); f.d.body.classList.toggle('sg-any', !!deep && key !== 'deep' && key !== 'decide' && key !== 'ask'); f.d.body.classList.toggle('sd-any', key === 'decide'); f.d.body.classList.toggle('aq-any', key === 'ask'); }
      const extra = REST + (look.shot || ''), sty = f.d.querySelector('style');
      const panels=extras.length?T.panels(S,key):[];
      const paint = () => {
        f.again = false; const v = f.v;
        v.innerHTML = '<nav class="' + (look.nav || '') + '" style="display:none!important"><div class="da-tools"></div></nav>' + (deep ? T.page(S, key, f.kit, deep) : f.kit ? (top || '') + (top && !both ? '' : T.page(S, key, f.kit)) : T.page(S, key));
        if (top && !f.kit) { const m = v.querySelector('.da-main'); if (m) { m.insertAdjacentHTML('beforebegin', top); if (!both) m.remove(); } }   // the ordinary look keeps its frame around it
        // Some looks keep their detail panels folded. The image still includes the records once.
        for(const [name,body] of panels) if(!v.querySelector('[data-yg-extra="'+name+'"]')) {
          if(body){const at=v.querySelector('.da-main')||v;let box=at.querySelector(':scope>.yg-extras');   // the same box as on the screen, so the look's own colours reach it
            if(!box){at.insertAdjacentHTML('beforeend','<div class="yg-extras l-'+look.id+'" style="display:grid;grid-template-columns:minmax(0,1fr);gap:16px;box-sizing:border-box;width:100%;padding:16px '+(at===v?28:0)+'px;text-align:left"></div>');box=at.lastElementChild;}
            box.insertAdjacentHTML('beforeend',body);window.YG.rvDress?.([box.lastElementChild],look.id);}
        }
        if (deep) deep.run(v, look.id, f.kit, 'shot'); else if (f.kit && (!top || both)) f.kit.run(v, 'shot'); v.querySelectorAll('.first,.dh-in,.da-wait').forEach(e => e.classList.remove('first', 'dh-in', 'da-wait'));
        v.insertAdjacentHTML('beforeend', '<div class="sh-foot"><span><b>' + T.esc(S.club || '') + '</b>　' + T.esc([S.season, title].filter(Boolean).join(' · ')) + '</span><span>야고비</span></div>');
        v.querySelectorAll('img[loading]').forEach(i => i.removeAttribute('loading'));   // the page is off screen, a lazy picture would never come
        // '누르면 …' says nothing on a picture
        const tw = f.d.createTreeWalker(v, 4), hint = []; while (tw.nextNode()) if (/누르면|눌러|카드 열기|제목으로 정렬/.test(tw.currentNode.data) && tw.currentNode.data.length < 80 && !tw.currentNode.parentElement?.closest('.wk-me,.wk-ps.me')) hint.push(tw.currentNode);
        hint.forEach(n => { n.data = n.data.split(/(?<=[.。])\s+|\s*·\s*/).filter(t => !/누르면|눌러|카드 열기|제목으로 정렬/.test(t)).join(' '); const q = n.parentElement; if (!q.textContent.trim() && !q.querySelector('img,svg')) q.style.display = 'none'; });
        f.busy++; T.images(v, () => f.busy--);
      };
      paint(); await artOf(f); sty.textContent = px(f)(rulesOf(f, extra)); paint();   // a look measures itself, so it is drawn again once its styles are there
      const end = Date.now() + 6000;
      while (Date.now() < end) {
        await wait(40); if (T.stop()) return null; if (f.again) { paint(); continue; }
        if (!f.busy && [...f.d.images].every(i => i.complete)) break;
      }
      sty.textContent = px(f)(rulesOf(f, extra)); await f.d.fonts.ready; await wait(0);
      const art = f.v.querySelector('nav').nextElementSibling, name = art.querySelector('h1,h2'), up = name ? name.getBoundingClientRect().top : 99;
      if (up < 16) art.style.setProperty('padding-top', (parseFloat(f.w.getComputedStyle(art).paddingTop) || 0) + 24 - up + 'px', 'important');   // a heading needs air above it, on the screen the tabs give it
      const foot = f.v.querySelector('.sh-foot'), r = art.getBoundingClientRect(); if (r.width < vw - 60) { foot.style.width = r.width + 'px'; foot.style.paddingInline = f.w.getComputedStyle(art).paddingLeft; }
      return f;
    }

    // ── the copy: pictures and letters are put inside, because a picture may not read anything from outside
    async function inside(url, side) {
      if (!url || /^(data:|#)/.test(url)) return url; const u = new URL(url, location.href).href; if (pics.has(u)) return pics.get(u);
      let r = ''; try { const q = await fetch(u); if (q.ok) { let b = await q.blob(); if (b.size > 60000 && side && !/svg/.test(b.type)) { const i = await createImageBitmap(b), k = Math.min(1, side / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); b = await new Promise(z => c.toBlob(z, 'image/webp', .92)) || b; } r = await dataUrl(b); } } catch (e) { }
      pics.set(u, r); if (pics.size > 160) pics.delete(pics.keys().next().value); return r;
    }
    async function cssIn(css) { const L = [...new Set([...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map(m => m[1]).filter(u => !/^(data:|#)/.test(u)))], M = new Map(); for (const u of L) M.set(u, await inside(u)); return css.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g, (m, u) => M.has(u) ? M.get(u) ? 'url("' + M.get(u) + '")' : 'none' : m); }
    async function face(name) {   // a font a look reads from its own file
      if (!name) return ''; if (faces[name]) return faces[name];
      const t = await (await fetch('/mod-' + name[0] + '.js?b=' + encodeURIComponent(T.tag))).text(), m = /atob\("([^"]+)"\)/.exec(t);
      return m ? faces[name] = '@font-face{font-family:' + name[1] + (name[2] ? ';font-weight:' + name[2] : '') + ';src:url(data:font/woff2;base64,' + m[1] + ')}' : '';
    }
    async function copy(f, port) {
      const v = f.v, box = [f.d.body, v, ...v.children].reduce((h, e) => Math.max(h, e.getBoundingClientRect().bottom), 0), W = f.vw, H = Math.max(Math.ceil(box), port ? 0 : W * .42), k = Math.min(K, 14000 / H);
      const cs = e => f.w.getComputedStyle(e), clear = c => /^(transparent|rgba\(.*, 0\))$/.test(c), bg = [v, f.d.getElementById('main'), f.d.body, f.d.documentElement].map(e => cs(e).backgroundColor).find(c => !clear(c)) || '#14161b';
      const lum = (bg.match(/[\d.]+/g) || []).slice(0, 3).reduce((n, v) => n + +v, 0); v.querySelector('.sh-foot').style.color = lum > 380 ? '#1c1c1e' : '#f3f3f5';
      const A = [...f.d.documentElement.querySelectorAll('*')], root = f.d.documentElement.cloneNode(true), B = [...root.querySelectorAll('*')];
      await Promise.all(A.map(async (e, i) => {
        const c = B[i], at = e.localName === 'image' ? (e.hasAttribute('href') ? 'href' : 'xlink:href') : 'src';
        if (e.localName === 'img' || e.localName === 'image') { const r = e.getBoundingClientRect(); c.setAttribute(at, await inside(e.getAttribute(at), Math.max(64, r.width, r.height) * 2) || 'data:,'); c.removeAttribute('loading'); c.removeAttribute('srcset'); }
        else if (e.localName === 'canvas') { const g = f.d.createElement('img'); g.src = e.toDataURL(); g.setAttribute('style', e.getAttribute('style') || ''); g.className = e.className; c.replaceWith(g); }
        else if (e.localName === 'details' && e.open) c.setAttribute('open', '');
        const s = c.getAttribute('style'); if (s && /v[hwm]|url\(/.test(s)) c.setAttribute('style', await cssIn(px(f)(s)));
      }));
      root.querySelectorAll('head,script').forEach(e => e.remove());
      const css = (await face(f.look.font || f.deep && ['recapbold', 'YgHeavy', '700 900'])) + (await cssIn(f.d.querySelector('style').textContent)).replace(/:root\b/g, 'html') + '\nhtml{display:block;width:' + W + 'px;height:' + H + 'px;overflow:hidden}body{display:block}';
      const xml = new XMLSerializer().serializeToString(root).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" style="font-size:' + cs(f.d.documentElement).fontSize + '" width="' + Math.round(W * k) + '" height="' + Math.round(H * k) + '" viewBox="0 0 ' + W + ' ' + H + '"><style>' + css.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</style><foreignObject width="' + W + '" height="' + H + '">' + xml + '</foreignObject></svg>';
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
      return { img, w: Math.round(W * k), h: Math.round(H * k), bg };
    }

    // season-story-v1: one block of a known size with its own css (a story card), k times as large. Same promise as a chapter: bookReady
    function card(html, css, W, H, k, name) {
      const c = document.createElement('canvas'); c.className = 'yb-print rc3'; c.width = W * k; c.height = H * k; c.setAttribute('role', 'img'); c.setAttribute('aria-label', name || '');
      c.bookReady = line = line.then(async () => {
        if (T.stop()) return false; const t = document.createElement('div'); t.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'); if (typeof html === "string") t.innerHTML = html; else t.appendChild(html); const L = [...t.querySelectorAll('[data-mga]')].flatMap(e => e.dataset.mga.split(' ')); let art = '';
        for (const n of new Set(L)) try { const r = await fetch('/v6-art-' + n + '.css?b=' + encodeURIComponent(T.tag)); if (r.ok) art += await r.text(); } catch (e) { }
        await Promise.all([...t.querySelectorAll('img')].map(async i => { const u = await inside(i.getAttribute('src'), Math.max(W, H) * k); for (const a of ['onload', 'onerror']) i.removeAttribute(a); if (u) { i.setAttribute('src', u); if (i.previousSibling?.localName === 'i') i.previousSibling.remove(); } else i.remove(); }));
        let fonts = await face(['recapbold', 'YgHeavy', '700 900']); await readSheets({}); const walk = L => { for (const [h, b] of L) if (h.startsWith('@font-face')) { if (/YgLatin/.test(b)) fonts += '@font-face{' + b + '}'; } else if (h.startsWith('@media') && Array.isArray(b)) walk(b); }; sheets.forEach(q => walk(q.L)); sheets = null;
        const text = (fonts.includes('url(/') || /url\(["']?(?!data:)/.test(fonts) ? await cssIn(fonts) : fonts) + '\n' + art.replace(/:root\b/g, 'svg') + '\n' + css, svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W * k + '" height="' + H * k + '" viewBox="0 0 ' + W + ' ' + H + '"><style>' + text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</style><foreignObject width="' + W + '" height="' + H + '">' + new XMLSerializer().serializeToString(t) + '</foreignObject></svg>';
        const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode(); c.getContext('2d').drawImage(img, 0, 0, W * k, H * k); c.dataset.ready = 'true'; return true;
      }).catch(e => { T.note('card ' + (e && e.message || e)); return false; });
      return c;
    }

    // the canvas is there at once, its picture follows (bookReady), so the share window can show it and the save can wait for it. One at a time.
    let line = Promise.resolve();
    function shot(S, key, title, look, shape) {
      const c = document.createElement('canvas'), port = shape === 'port'; c.className = 'yb-print rc3'; c.width = port ? 1080 : 1920; c.height = port ? 1350 : 1080; c.dataset.print = key;
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', [S.club, S.season, title].filter(Boolean).join(' · '));
      c.bookReady = line = line.then(async () => {
        if (T.stop()) return false; const f = await draw(S, key, title, look, shape); if (!f) return false;
        const p = await copy(f, port); c.width = p.w; c.height = p.h; const g = c.getContext('2d'); g.fillStyle = p.bg; g.fillRect(0, 0, p.w, p.h); g.drawImage(p.img, 0, 0, p.w, p.h); c.dataset.ready = 'true'; return true;
      }).catch(e => { T.note('shot ' + look.id + ' ' + key + ' ' + (e && e.message || e)); return false; });
      return c;
    }
    return { shot, card, close };
  };
})();
