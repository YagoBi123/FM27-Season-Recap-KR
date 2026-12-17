/* 세로 네 컷 · the index is the commit point. IndexedDB objects are immutable and
   content-addressed, so an interrupted save cannot invalidate an older edition. */
(function (Y) {
  'use strict';
  const prefix = 'yagobi.outlets.toon4.';
  const tags = 'reversal misread echo delay swap callback irony deadpan understatement exaggeration contrast silence relief reunion promise kindness nostalgia pride hope surprise confusion detour coincidence discovery'.split(' ');
  // The schema is independent of the optional drawing pack. Replays retain readable lines if it fails.
  const ids = {
    bg: 'bench touchline goal stands locker press office training tactics rain tunnel street cafe bus stadium home',
    cam: 'wide mid close over', who: 'manager player coach agent fan reporter',
    expr: 'calm joy shock anger worry smug sad laugh focus proud', pose: 'rest point shrug cross cheer think wave run gasp offer',
    side: 'left right', props: 'ball flag cup clock whistle contract mic board boots gloves bottle camera cone ticket scarf phone',
    fx: 'none speed shock spark sweat gloom heart confetti wind light'
  };
  Object.keys(ids).forEach(k => { ids[k] = new Set(ids[k].split(' ')); });
  const fields = ['club','issue','season','outlet','article','revision','target'];
  const same = (a,b) => fields.every(k => a[k] === b[k]);
  const source = (a,b) => ['club','issue','outlet','article','target'].every(k => a[k] === b[k]);
  const str = (v,n) => typeof v === 'string' && !!v.trim() && v.length <= n;
  const corrupt = '네 컷 보관 기록을 확인할 수 없어요. 정상 백업으로 되살려 주세요.';
  const stale = '기사나 저장본이 바뀌었어요. 원문에서 다시 열어 주세요.';
  const unavailable = '네 컷을 보관할 공간과 브라우저 권한을 확인해 주세요.';
  function requireOk(ok,message) { if (!ok) throw new Error(message || corrupt); }
  function validFields(x) { return !!x && fields.every(k => str(x[k],1024)); }
  function index(ctx) {
    requireOk(str(ctx.career,1024) && validFields(ctx), stale);
    const key = prefix + ctx.career, before = localStorage.getItem(key);
    const data = before == null ? { v:1, rows:[] } : JSON.parse(before);
    requireOk(data && data.v === 1 && Array.isArray(data.rows) && data.rows.every(r =>
      validFields(r) && /^[a-f0-9]{64}$/.test(r.id) && Number.isSafeInteger(r.serial) && r.serial > 0));
    return {key,before,rows:data.rows};
  }
  function commit(ix, stillCurrent) {
    requireOk(!stillCurrent || stillCurrent(), stale);
    requireOk(localStorage.getItem(ix.key) === ix.before, stale);
    const raw = JSON.stringify({v:1,rows:ix.rows});
    localStorage.setItem(ix.key,raw);
    requireOk(localStorage.getItem(ix.key) === raw, unavailable);
  }
  async function locked(ctx,fn) {
    requireOk(navigator.locks && crypto.subtle, unavailable);
    return navigator.locks.request(prefix + ctx.career, () => fn(index(ctx)));
  }
  async function digest(body) {
    const data = new TextEncoder().encode(JSON.stringify(body));
    const bytes = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
  }
  function db() {
    return new Promise((resolve,reject) => {
      const rq = indexedDB.open('yagobi-toon4',1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('episodes');
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = rq.onblocked = () => reject(new Error(unavailable));
    });
  }
  async function transact(mode,operation) {
    const conn = await db();
    try {
      return await new Promise((resolve,reject) => {
        const tx = conn.transaction('episodes',mode);
        const requests = operation(tx.objectStore('episodes'));
        tx.oncomplete = () => resolve(requests.map(r => r.result));
        tx.onabort = () => reject(new Error(unavailable));
      });
    } finally { conn.close(); }
  }
  async function bodies(career,rows) {
    if (!rows.length) return [];
    const all = await transact('readonly', st => rows.map(r => st.get([career,r.id])));
    await Promise.all(all.map(async (b,i) => {
      const r = rows[i];
      requireOk(b && b.v === 1 && b.artVersion === 1 && b.career === career && same(b,r) &&
        b.serial === r.serial && b.signatures && b.receipt && validDraft({title:b.title,tag:b.tag,panels:b.panels}) &&
        await digest(b) === r.id);
    }));
    return all;
  }
  function episode(r,b,rows) {
    const chosen = rows.find(o => source(o,r) && o.follow);
    return Object.assign({},b,{id:r.id,follow:chosen && chosen.follow});
  }
  async function list(ctx) {
    const all = index(ctx).rows, rows = all.filter(r => same(r,ctx)).reverse();
    const records = await bodies(ctx.career,rows);
    return rows.map((r,i) => episode(r,records[i],all));
  }

  const shape = (x,keys) => x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).sort().join(' ') === keys;
  const text = (v,n) => str(v,n) && /[가-힣]/u.test(v) && !/[^가-힣 .,!?\u2026~]/u.test(v);
  function validDraft(d) {
    return shape(d,'panels tag title') && text(d.title,16) && tags.includes(d.tag) &&
      Array.isArray(d.panels) && d.panels.length === 4 && d.panels.every(p =>
        shape(p,'bg cam chars fx lines props') && ids.bg.has(p.bg) && ids.cam.has(p.cam) && ids.fx.has(p.fx) &&
        Array.isArray(p.lines) && p.lines.length === 1 && text(p.lines[0],24) &&
        Array.isArray(p.props) && p.props.length <= 2 && new Set(p.props).size === p.props.length && p.props.every(v => ids.props.has(v)) &&
        Array.isArray(p.chars) && p.chars.length >= 1 && p.chars.length <= 2 &&
        p.chars.every(c => shape(c,'expr pose side who') && ids.who.has(c.who) && ids.expr.has(c.expr) && ids.pose.has(c.pose) && ids.side.has(c.side)) &&
        new Set(p.chars.map(c => c.side)).size === p.chars.length);
  }
  function normalize(t,names) {
    let v = t.normalize('NFKC').toLowerCase();
    for (const name of names) v = v.split(name).join('인물');
    return v.replace(/\p{N}+/gu,'수').replace(/[^\p{L}\p{N}]/gu,'');
  }
  function signatures(d,ctx) {
    const names = [ctx.team,ctx.club,ctx.game && ctx.game.opp].concat(ctx.names || []).filter(n => str(n,256))
      .map(n => n.normalize('NFKC').toLowerCase()).sort((a,b) => b.length-a.length);
    const norm = t => normalize(t,names), lines = d.panels.map(p => norm(p.lines[0]));
    const scenes = d.panels.map(p => JSON.stringify([p.bg,p.cam,
      p.chars.map(c => [c.side,c.who,c.expr,c.pose]).sort(),p.props.slice().sort()]));
    if (!norm(d.title) || lines.includes('') || new Set(lines).size !== 4 || new Set(scenes).size !== 4) return null;
    // Treat small changes to particles, ornaments, FX or prop order as the same ending or frame.
    const end = lines[3].replace(/코너킥|구석|모퉁이/g,'코너').replace(/공짜|무상/g,'무료')
      .replace(/내년|다음해/g,'내년').replace(/기다려|기다리/g,'기다림').replace(/시계|시간/g,'시간');
    return {title:norm(d.title),lines,script:lines.join(' '),end,visual:scenes.join('|')};
  }
  function dice(a,b,n) {
    if (a === b) return 1;
    const grams = s => new Set(Array.from({length:Math.max(0,s.length-n+1)},(_,i) => s.slice(i,i+n)));
    const x = grams(a), y = grams(b);
    if (!x.size || !y.size) return 0;
    let count = 0;
    for (const g of x) if (y.has(g)) count++;
    return 2*count/(x.size+y.size);
  }
  function novel(s,history) {
    if (!s) return false;
    for (let i = history.length-1; i >= 0; i--) {
      const old = history[i].signatures;
      if (s.script === old.script || s.end === old.end || s.visual === old.visual) return false;
      if (i >= history.length-30 && (s.title === old.title ||
          s.lines.filter(l => old.lines.includes(l)).length >= 2 ||
          dice(s.script,old.script,3) >= .62 || dice(s.end,old.end,2) >= .72)) return false;
    }
    return true;
  }

  async function checkRoom() {
    let used = 0;
    for (let i=0;i<localStorage.length;i++) {
      const k = localStorage.key(i);
      if (k) used += k.length + (localStorage.getItem(k) || '').length;
    }
    requireOk(used + 16384 < 5*1024*1024, unavailable);
    if (navigator.storage && navigator.storage.estimate) {
      const q = await navigator.storage.estimate();
      if (q.quota != null && q.usage != null) requireOk(q.quota-q.usage > 131072, unavailable);
    }
    // A failed capability check must block the paid action before it is offered.
    const probe = 'toon4-check-' + crypto.randomUUID();
    try {
      localStorage.setItem(probe,'1');
      requireOk(localStorage.getItem(probe) === '1', unavailable);
    } finally { localStorage.removeItem(probe); }
    await transact('readwrite',st => [st.put(1,probe),st.delete(probe)]);
  }
  async function inspect(ctx,ix) {
    const club = ix.rows.filter(r => r.club === ctx.club);
    const history = await bodies(ctx.career,club);
    const serial = 1 + club.reduce((n,r) => same(r,ctx) ? Math.max(n,r.serial) : n,0);
    const banned = [...new Set(history.filter(e => e.issue === ctx.issue).map(e => e.tag))];
    return {history,serial,banned,exhausted:banned.length === tags.length};
  }
  async function prepare(ctx) {
    return locked(ctx,async ix => {
      const {history,serial,banned,exhausted} = await inspect(ctx,ix);
      if (!exhausted) await checkRoom();
      // The host sees only editorial IDs. Include recent club motifs when this still
      // leaves two options, never treat another fixture's history as exhaustion.
      const recent = history.slice(-3).map(b => b.tag).reverse().filter(t => !banned.includes(t));
      const extra = [...new Set(recent)].slice(0,Math.max(0,tags.length-2-banned.length)).reverse();
      return {banned:banned.concat(extra),serial,exhausted};
    });
  }
  async function save(ctx,drafts,receipt,stillCurrent) {
    stillCurrent = stillCurrent || ctx.current;
    return locked(ctx,async ix => {
      const {history,serial,banned,exhausted} = await inspect(ctx,ix);
      requireOk(ctx.serial == null || ctx.serial === serial, stale);
      requireOk(receipt && str(receipt.id,160) && !history.some(h => h.receipt.id === receipt.id), stale);
      if (exhausted || !Array.isArray(drafts) || drafts.length > 2) return null;
      for (const d of drafts) {
        if (!validDraft(d) || banned.includes(d.tag)) continue;
        const sig = signatures(d,ctx);
        if (!novel(sig,history)) continue;
        const row = {serial};
        fields.forEach(k => { row[k] = ctx[k]; });
        const body = Object.assign({},row,d,{
          career:ctx.career, v:1, artVersion:1, source:'ai', createdAt:Date.now(), signatures:sig,
          team:String(ctx.team || ctx.club), color:ctx.color || '', fact:String(ctx.fact || ''), receipt
        });
        // A receipt reference, the selected script, parts and all fingerprints commit together.
        row.id = await digest(body);
        requireOk(!stillCurrent || stillCurrent(), stale);
        await transact('readwrite',st => [st.add(body,[ctx.career,row.id])]);
        ix.rows.push(row);
        try { commit(ix,stillCurrent); }
        catch (err) {
          // Never remove an object referenced by a completed index commit.
          if (!(localStorage.getItem(ix.key) || '').includes(row.id)) {
            await transact('readwrite',st => [st.delete([ctx.career,row.id])]).catch(() => {});
          }
          throw err;
        }
        return episode(row,body,ix.rows);
      }
      return null;
    });
  }
  async function choose(ctx,id,reply) {
    return locked(ctx,async ix => {
      const row = ix.rows.find(r => r.id === id && same(r,ctx));
      requireOk(row && reply && ['A','B'].includes(reply.choice) && str(reply.headline,160) && str(reply.text,320),stale);
      const [body] = await bodies(ctx.career,[row]);
      const related = ix.rows.filter(r => source(r,row));
      requireOk(!related.some(r => r.follow && r.follow.published),'이미 다음 호에 실린 답변이에요.');
      for (const r of related) delete r.follow;
      row.follow = {choice:reply.choice,headline:reply.headline,text:reply.text,after:String(ctx.today || '').slice(0,10),published:''};
      commit(ix,ctx.current);
      return episode(row,body,ix.rows);
    });
  }
  Y.toon4Store = {list,prepare,save,choose};
})(window.YG);

// Newspaper · consent and reader. Loaded only on article action, never by the AI job queue.
(function (Y) {
  'use strict';
  const store = Y.toon4Store;
  const bgName = {bench:'벤치', touchline:'터치라인', goal:'골문', stands:'관중석', locker:'라커룸',
    press:'기자회견장', office:'사무실', training:'훈련장', tactics:'전술판', rain:'비 오는 관중석',
    tunnel:'선수 통로', street:'경기장 앞', cafe:'카페', bus:'구단 버스', stadium:'경기장', home:'집'};
  const whoName = {manager:'감독',player:'선수',coach:'코치',agent:'에이전트',fan:'팬',reporter:'기자'};
  const faceName = {calm:'차분한',joy:'기쁜',shock:'놀란',anger:'화난',worry:'걱정스러운',smug:'의기양양한',
    sad:'슬픈',laugh:'웃는',focus:'집중한',proud:'뿌듯한'};
  const cams = {wide:'원경',mid:'중경',close:'근접',over:'어깨 너머'};
  const svgNS = 'http://www.w3.org/2000/svg';
  function tag(type, cls, value) {
    const n = document.createElement(type);
    if (cls) n.className = cls;
    if (value != null) n.textContent = String(value);
    return n;
  }
  function icon(name) {
    const s = document.createElementNS(svgNS, 'svg'), p = document.createElementNS(svgNS, 'path');
    s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true');
    s.setAttribute('class','icon'); s.setAttribute('stroke','currentColor');
    s.setAttribute('stroke-width','1.9'); s.setAttribute('stroke-linecap','round');
    s.setAttribute('stroke-linejoin','round'); s.setAttribute('fill','none');
    p.setAttribute('d', {
      back:'M20 12H4m6-6-6 6 6 6', close:'m6 6 12 12M6 18 18 6',
      check:'M4 12l5 5L20 6', next:'M4 12h16m-6-6 6 6-6 6',
      pen:'m4 16 12-12a2.83 2.83 0 0 1 4 4L8 20l-5 1 1-5Z M14 6l4 4M14 21h7',
      paper:'M5 20h14a2 2 0 0 0 2-2V7h-4M5 20a2 2 0 0 1-2-2V3h14v15a2 2 0 0 0 2 2M7 7h6M7 11h6M7 15h3',
      save:'M6 3h12v18l-6-4-6 4z', bubble:'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-6 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M8 9h8M8 13h5'
    }[name]);
    s.append(p); return s;
  }
  function button(text, action, cls, glyph) {
    const b = tag('button', cls); b.type = 'button';
    if (glyph) b.append(icon(glyph));
    b.append(tag('span', '', text)); b.addEventListener('click', action);
    return b;
  }
  function label(text, glyph, cls) {
    const x = tag('div', 'row ' + (cls || '')); x.append(icon(glyph), tag('span','',text)); return x;
  }
  function brand() {
    const b = tag('div','brand'), stamp = tag('b','stamp');
    stamp.append(tag('i'),tag('i'),tag('i'),tag('i')); b.append(stamp, tag('strong','','에펨툰'));
    return b;
  }
  function number(n) { return Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString('ko-KR') : '미확인'; }
  function current(c) { try { return !!c.current(); } catch (_) { return false; } }
  function enabled(c) { try { return !!(c.canMake && c.enabled() && navigator.onLine !== false); } catch (_) { return false; } }
  function wire(c, plan) {
    const {career,club,season,outlet,article,revision,game} = c;
    return {source:{career,club,season,outlet,article,revision,game:game || null},
      bans:plan.banned,enabled:true,storage:true};
  }
  function problem(msg) { const e = new Error(msg); e.toon4 = true; return e; }
  const disconnected = '연결 상태를 확인해 주세요. 요청을 다시 보내지 않았어요.';
  async function api(path, data) {
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 15000);
    try {
      const r = await fetch('/api/ai/toon4/' + path, {
        method:data ? 'POST' : 'GET', mode:'same-origin', credentials:'same-origin', cache:'no-store',
        redirect:'error', signal:abort.signal, headers:data ? {'Content-Type':'application/json'} : {},
        body:data ? JSON.stringify(data) : undefined
      });
      const body = await r.json();
      if (!r.ok || !body || !body.ok) {
        const e = problem(String(body && body.error || disconnected).slice(0,220));
        e.rejected = !!body && body.ok === false; e.receipt = body && body.receipt;
        throw e;
      }
      return body;
    } finally { clearTimeout(timer); }
  }
  function pack() {
    if (Y.toon4Art) return Promise.resolve(Y.toon4Art);
    return new Promise((resolve,reject) => {
      const missing = () => reject(problem('그림 파일을 열 수 없어요. 저장한 대사는 그대로 남아 있어요.'));
      Y.loadMod('oltoon4-parts-ink', () => Y.toon4Art ? resolve(Y.toon4Art) : missing(), missing);
    });
  }
  // Only opaque request IDs, never approval tokens. A disconnected reader can ask for status, not resend.
  function pending(c, item) {
    const key = 'yg4.pending.' + c.revision;
    try {
      if (item === null) { sessionStorage.removeItem(key); return; }
      if (item) { sessionStorage.setItem(key, JSON.stringify(item)); return; }
      const p = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (p && p.scope === JSON.stringify([c.career,c.club,c.season,c.issue,c.article,c.outlet,c.revision]) &&
          /^[0-9a-f]{64}$/i.test(p.id) && Number.isSafeInteger(p.serial)) return p;
    } catch (_) { if (item) throw problem('요청 번호를 보관할 공간이 부족해요.'); }
  }
  function receipt(r, accepted) {
    const d = tag('details','receipt');
    const src = {reported:'공급자 보고',estimated:'추정',unknown:'미확인'}[r.source] || '미확인';
    const total = r.source === 'unknown' ? '사용량 미확인' : number(r.total) + '토큰';
    d.append(tag('summary','','사용 내역 · ' + total),
      tag('p','', [r.provider,r.model].filter(Boolean).join(' · ')),
      tag('p','', '입력 ' + number(r.input) + ' · 출력 ' + number(r.output) + ' · 이미지 0'),
      tag('p','', '합계 ' + total + ' · ' + src + ' · ' + (accepted ? '채택' : '미채택')));
    return d;
  }
  const css = `:host{all:initial;color-scheme:light;font:15px/1.55 "Pretendard","Malgun Gothic",system-ui,sans-serif;letter-spacing:-.02em}
*{box-sizing:border-box}button,select,summary{font:inherit;cursor:pointer;letter-spacing:inherit}button,select{display:inline-flex;gap:8px;align-items:center;justify-content:center;color:inherit;border:1px solid var(--rule);background:none;padding:10px 15px;font-size:14px;font-weight:700;line-height:1.45;border-radius:var(--radius)}
button:hover,select:hover,summary:hover{background:var(--hover)}button:disabled{cursor:default;opacity:.55}
button:focus-visible,select:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:3px solid #268ae0;outline-offset:3px}
h1,h2,h3,p,figure,blockquote,ol,li{padding:0;margin:0}h1,h2,h3{line-height:1.28;letter-spacing:-.055em}p{font-size:14px}h1{font-size:clamp(26px,2vw,36px)}h2{font-size:24px}h3{font-size:18px}
dialog{--desk:#14202a;--side:#fcf5e8;--muted:#b3c1ca;--accent:#ffc96c;--btn:#a52e25;--radius:8px;--paper:#fffaf0;--ink:#201f22;--rule:#cfc6b5;--hover:#ede6d8;--soft:#625c55;
  margin:auto;position:fixed;inset:0;width:min(550px,95vw);max-width:none;padding:0;border:none;max-height:94dvh;overflow:auto;overscroll-behavior:contain;
  border-radius:calc(var(--radius) * 1.5);background:var(--paper);color:var(--ink);box-shadow:0 18px 84px #0007;word-break:keep-all;overflow-wrap:anywhere}
dialog.pixel{--desk:#332238;--muted:#dfc9db;--accent:#ffcd70;--btn:#8d293e;--ink:#302037;--hover:#f7e6c7;--rule:#d6b687;--soft:#674e50;--paper:#fff6dc;--radius:1px;box-shadow:0 0 0 4px #211326,5px 5px 0 4px #c88f50}
dialog::backdrop{background:rgba(6,12,20,.76);backdrop-filter:blur(3px)}
dialog.pixel::backdrop{background:rgba(29,17,34,.75)}
dialog.read{width:min(1060px,95vw);height:min(94dvh,1450px);overflow:hidden}
.icon{width:18px;height:18px;flex:none;vertical-align:middle}button.plain{border:0;padding:7px}
.row,.brand,.bar,.actions,.top{display:flex;align-items:center;gap:8px}.bar,.top,.actions{justify-content:space-between}
.bar{padding:14px 24px;background:var(--desk);color:var(--side);gap:14px}
.bar .plain:hover,.rail button:hover{background:#ffffff18}
.brand{gap:10px;white-space:nowrap}.brand strong{font-size:22px;font-weight:1000;letter-spacing:-.09em;transform:skewX(-6deg)}
.pixel .brand strong{transform:none;font-family:"Malgun Gothic",sans-serif;letter-spacing:-.05em}
.stamp{display:grid;width:27px;height:25px;grid-template-columns:1fr 1fr;gap:2px;transform:skewX(-8deg)}
.stamp i{background:var(--accent)}.stamp i:nth-child(3){background:#f46b49}.pixel .stamp{transform:none}
.inner{padding:26px 30px 28px}.inner h2{margin-bottom:12px}.inner p+p{margin-top:7px}
.minor{font-size:13px;color:var(--soft);font-weight:600}.volume{font:700 12px/1.2 Consolas,monospace;letter-spacing:.08em}
.fact{padding:12px 15px;background:var(--hover);border-left:3px solid var(--btn);font-weight:700;margin:17px 0}
.cost{margin:20px 0 10px;padding:15px 0;border-block:1px solid var(--rule)}.cost p{margin-top:8px}.cost .top{align-items:baseline;flex-wrap:wrap}
.cost strong{font-size:23px;font-weight:900;letter-spacing:-.05em;color:var(--btn)}
.actions{gap:10px;margin-top:22px;flex-wrap:wrap}.actions button{flex:auto}
button.primary{background:var(--btn);color:white;border-color:transparent;font-weight:800}
button.primary:hover{filter:brightness(1.12)}
.notice{font-weight:650;color:var(--btn);font-size:14px}
.layout{height:100%;display:grid;grid-template-columns:minmax(270px,30%) minmax(0,1fr)}
.rail{display:flex;flex-direction:column;min-height:0;overflow:auto;background:var(--desk);color:var(--side);padding:24px;gap:18px;
  --rule:#ffffff40;--hover:#ffffff18;--soft:var(--muted);scrollbar-width:thin;scrollbar-color:#ffffff66 transparent}
.rail .bar{padding:0}.rail .volume,.rail .row{color:var(--accent)}.rail button{width:100%}
.rail .source{border-block:1px solid var(--rule);padding:18px 0}
.source h3{font-size:19px;margin:8px 0 6px}.source p{color:var(--muted);font-size:13px}
.saved{display:grid;gap:9px}.saved label{font-size:14px;font-weight:800}.saved select{width:100%;padding:8px;min-width:0;text-overflow:ellipsis}.saved option{color:var(--ink);background:var(--paper)}
.rail .make{color:var(--accent);border-color:var(--accent)}
.toc{display:grid;gap:5px}.toc button{justify-content:start;border:0;color:var(--muted);padding:7px 9px;text-align:left;font-size:14px;gap:14px}
.toc b{font:700 13px Consolas,monospace;color:inherit}
.toc button[aria-current=true]{background:#ffffff14;color:var(--side);box-shadow:inset 3px 0 0 var(--accent)}
.toc button[aria-current=true] b{color:var(--accent)}
.foot{margin-top:auto;display:grid;gap:12px}
.sheet>.receipt{display:none}.receipt{font-size:13px;margin-top:12px}.receipt p{font-size:13px;margin:5px 0}.receipt summary{padding:6px 0;font-weight:700}
.rail .receipt{color:var(--muted);margin:0}.rail .receipt summary{color:var(--side)}
.sheet{position:relative;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:0 clamp(16px,3vw,46px) 35px;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:#a49a86 transparent;scroll-padding-top:18px}
.sheet:focus-visible{outline-offset:-4px}
.sheet .top{gap:14px;color:var(--btn);padding:24px 0 10px;border-bottom:3px double var(--ink);font-size:14px;font-weight:800;flex-wrap:wrap}
.title{display:flex;align-items:baseline;gap:12px;justify-content:space-between;flex-wrap:wrap;margin:18px 0}
.title .minor{white-space:nowrap}
.panels{list-style:none;display:grid;grid-template-columns:minmax(0,1fr);gap:9px}
.panel{position:relative;border:3px solid #221d19;background:#e7dcc2;container-type:inline-size;isolation:isolate}
.panel svg{display:block;width:100%;height:auto}
.balloon{width:fit-content;position:absolute;z-index:1;inset:3.2% auto auto 6%;max-width:88%;padding:.45em 1.05em .55em;letter-spacing:-.065em;background:#fffefa;color:#161614;border:clamp(2px,.42cqw,3px) solid currentColor;
  border-radius:55% 47% 50% 42% / 51% 54% 50% 48%;font-size:clamp(18px,4cqw,28px);font-weight:1000;
  line-height:1.22;text-align:center;word-break:keep-all;text-wrap:balance;box-shadow:2px 3px 0 #17151361}
.balloon.long{font-size:clamp(16px,3.45cqw,24px);border-radius:10%/45%}
.balloon:before,.balloon:after{content:"";position:absolute;left:29%;top:calc(100% - .2em);background:#161614;width:1.1em;height:.96em;clip-path:polygon(0 0,100% 0,25% 100%)}
.balloon:after{background:#fffefa;transform:translateY(-.2em) scale(.76)}
.right{left:auto;right:6%}.right:before,.right:after{left:auto;right:29%}
.missing{padding:1em;font-size:13px}.missing+.balloon{position:relative;inset:auto;margin:12px}
.credit{margin:14px 0 24px;color:var(--soft);font-size:13px}
.reply{padding:20px 0;border-block:2px solid var(--ink)}.reply h2{margin:0 0 6px}.choices{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0 0}
.choices button[aria-pressed=true]{background:var(--desk);border-color:transparent;color:var(--side)}
.preview{border-left:4px solid var(--btn);padding:15px 18px;background:var(--hover);margin-top:14px}
.preview b{font-size:13px;color:var(--btn)}.preview h3{margin:5px 0}.preview button{margin-top:12px}
.bottom{margin:20px auto 0;display:flex}.mobile{display:none}
@media(max-width:800px){
 .layout{display:flex;flex-direction:column}.rail{padding:10px 15px;gap:9px;flex:none;max-height:32dvh}
 .rail .source,.rail .toc,.rail .foot{display:none}.rail .bar{gap:8px}.mobile,.sheet>.receipt{display:block}
 .rail .mobile{width:auto}.saved{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.saved select{flex:1 1 130px}
 .saved button{width:auto;font-size:13px;padding:6px 9px}.sheet{padding-inline:12px}.sheet .top{padding-top:14px}
 .stamp{width:21px;height:20px}.brand strong{font-size:19px}.inner{padding:20px}
 .panel{border-width:2px}.choices{grid-template-columns:1fr}
}
@media(max-width:460px){.balloon.long{position:relative;inset:auto;margin:8px auto}.panel:has(.long){display:flex;flex-direction:column-reverse}.panel:has(.long) .balloon:after,.panel:has(.long) .balloon:before{display:none}}
`;
  function open(c, trigger) {
    if (document.getElementById('yg-toon4')) return;
    const host = tag('div'); host.id = 'yg-toon4';
    const shadow = host.attachShadow({mode:'open'}), dlg = tag('dialog');
    const pixel = document.documentElement.dataset.uiskin === 'pixel-town';
    shadow.append(tag('style','',css),dlg);
    document.body.append(host);
    dlg.setAttribute('aria-label','에펨툰 네 컷');
    const scroll = [];
    for (let p = trigger; p; p = p.parentElement) {
      if (p.scrollTop || p.scrollLeft) scroll.push([p,p.scrollTop,p.scrollLeft]);
    }
    let serial = 0, saved = [], viewing = null, mode, observer, art, artError;
    const alive = id => serial === id && host.isConnected && dlg.open;
    const stale = '원문이나 설정이 바뀌었어요. 기사에서 다시 열어 주세요.';
    function close() {
      serial++;
      if (observer) observer.disconnect();
      window.removeEventListener('popstate',close);
      if (dlg.open) dlg.close();
      host.remove();
      if (trigger && trigger.isConnected) trigger.focus({preventScroll:true});
      for (const [el,y,x] of scroll) if (el.isConnected) { el.scrollTop = y; el.scrollLeft = x; }
    }
    function cancel() {
      if (viewing && mode !== 'read' && mode !== 'sent') read(viewing);
      else close();
    }
    function clear(next) {
      if (observer) observer.disconnect();
      mode = next; dlg.replaceChildren(); dlg.scrollTop = 0;
      dlg.className = (pixel ? 'pixel ' : '') + next; return ++serial;
    }
    function topbar() {
      const b = tag('div','bar'), x = button('원문으로',close,'plain','back');
      b.append(brand(), x); return b;
    }
    function card(next, title, desc) {
      clear(next);
      const inner = tag('div','inner');
      inner.append(tag('h2','',title));
      if (desc) inner.append(tag('p','',desc));
      dlg.append(topbar(),inner); return inner;
    }
    function waiting(sent) {
      const inner = card(sent ? 'sent' : 'busy', sent ? '대본 두 편을 기다리고 있어요' : '기사를 확인하고 있어요',
        sent ? '이미 승인한 요청은 창을 닫아도 사용량이 생길 수 있어요. 원문에서 같은 요청의 결과를 확인할 수 있어요.' : '');
      inner.setAttribute('role','status');
      const b = button(sent ? '닫기' : '취소', sent ? close : cancel);
      const row = tag('div','actions'); row.append(b); inner.append(row); b.focus();
      return serial;
    }
    function message(title,info,r,check) {
      const inner = card('message',title,info);
      if (r) inner.append(receipt(r,false));
      const row = tag('div','actions'), back = button(viewing ? '다시 보기 · 0토큰' : '원문으로',cancel);
      row.append(back);
      if (check) row.append(button('기존 요청 결과 확인',()=>status(check), 'primary'));
      inner.append(row); back.focus();
    }
    function explain(e) {
      return e && (e.toon4 || /[가-힣]/u.test(e.message)) ? e.message : disconnected;
    }
    async function preview() {
      const id = waiting(false);
      try {
        if (!current(c) || !enabled(c)) throw problem('AI 연결과 기사 상태를 확인한 뒤 다시 열어 주세요.');
        const plan = await store.prepare(c);
        if (!alive(id)) return;
        if (plan.exhausted) return message('새 결말을 모두 실었어요','저장한 네 컷은 언제든지 무료로 다시 볼 수 있어요.');
        const request = wire(c,plan), q = await api('preview',request);
        if (!alive(id)) return;
        if (!current(c) || !enabled(c) || !/^[a-f0-9]{64}$/i.test(q.token) || !/^[a-f0-9]{64}$/i.test(q.id) ||
          !q.model || ![q.input,q.example,q.limit].every(n=>Number.isSafeInteger(n) && n>0)) throw problem(stale);
        const inner = card('quote','AI 네 컷을 만들까요?',
          '기사에서 확인한 사실과 그림 부품 목록, 최근에 쓴 결말 유형만 보냅니다. 팀명과 실명은 보내지 않아요.');
        inner.append(tag('p','fact',q.fact),label(q.provider + ' · ' + q.model,'pen'),
          tag('p','minor','텍스트 요청 한 번 · 대본 두 편 중 한 편 채택 · 내장 그림 사용'));
        const cost = tag('div','cost'), line = tag('div','top');
        line.append(tag('b','','예상 사용량'),tag('strong','','약 ' + number(q.input+q.example) + '토큰'));
        cost.append(line,tag('p','','입력 약 ' + number(q.input) + ' + 출력 예시 약 ' + number(q.example) + '토큰'),
          tag('p','minor','출력 제한 ' + number(q.limit) + '토큰 · 금액 미확인 · 설정한 AI 키로 과금'));
        inner.append(cost,tag('p','minor','실제 사용량은 다를 수 있어요. 대본이 중복되거나 실리지 않아도 사용량이 생길 수 있어요. 자동으로 다시 요청하지 않아요.'));
        const row = tag('div','actions'), back = button('취소',cancel);
        const approval = serial;
        const confirm = button('이번에 한 번 생성', async ev => {
          if (!ev.isTrusted || !alive(approval) || confirm.disabled) return;
          confirm.disabled = true;
          const pendingId = waiting(false);
          let sent = false, active = pendingId, task;
          try {
            const latest = await store.prepare(c);
            if (!alive(pendingId)) return;
            if (!enabled(c) || !current(c) || pending(c) || plan.serial !== latest.serial || latest.exhausted ||
              JSON.stringify(request) !== JSON.stringify(wire(c,latest))) throw problem(stale);
            task = {id:q.id,serial:plan.serial,fact:q.fact,scope:JSON.stringify([c.career,c.club,c.season,c.issue,c.article,c.outlet,c.revision])};
            pending(c,task);
            active = waiting(true);
            sent = true;
            const res = await api('confirm',Object.assign({},request,{id:q.id,token:q.token}));
            if (!alive(active)) return;
            if (res.id !== q.id) throw problem(disconnected);
            await status(task);
          } catch (e) {
            if (!alive(active)) return;
            if (sent && e.rejected) pending(c,null);
            const unknown = sent && !e.rejected;
            message(unknown ? '요청 결과를 확인해 주세요' : '생성을 시작하지 못했어요',
              explain(e) + (unknown ? ' 이미 보낸 요청에는 사용량이 생길 수 있어요.' : ''), e.receipt,unknown && task);
          }
        },'primary','pen');
        row.append(back,confirm); inner.append(row); back.focus();
      } catch (e) { if (alive(id)) message('지금은 만들 수 없어요',explain(e)); }
    }
    async function status(task) {
      const id = waiting(true);
      let r;
      try {
        const start = Date.now();
        while (alive(id) && Date.now()-start < 120000) {
          if (!current(c)) throw problem(stale);
          r = await api('status?id=' + encodeURIComponent(task.id));
          if (!alive(id)) return;
          if (r.id !== task.id) throw problem(disconnected);
          if (r.state !== 'running') break;
          await new Promise(resolve => setTimeout(resolve,1250));
        }
        if (!alive(id)) return;
        if (!current(c)) throw problem(stale);
        if (!r || r.state === 'running') throw problem('응답을 기다리는 중이에요. 결과만 다시 확인해 주세요.');
        if (r.state !== 'done' || !r.receipt || r.receipt.id !== task.id) {
          pending(c,null);
          return message('이번 편은 싣지 못했어요',r.error || '사용량을 확인해 주세요. 다른 대본을 자동 요청하지 않아요.',r.receipt);
        }
        const ep = await store.save(Object.assign({},c,{fact:task.fact,serial:task.serial}),r.drafts || [],r.receipt,
          () => alive(id) && current(c));
        if (!alive(id)) return;
        pending(c,null);
        if (!ep) return message('새로 실을 대본이 없어요',
          '두 대본 모두 이전 편과 비슷하거나 기준에 맞지 않았어요. 다시 요청하면 사용량이 추가돼요.',r.receipt);
        saved.unshift(ep);
        try { c.refresh(); } catch (_) { /* the next paint also reads the saved index */ }
        read(ep);
      } catch (e) {
        if (!alive(id)) return;
        // A definitive rejection has no recoverable result. Network uncertainty stays status-only.
        if (e.rejected) pending(c,null);
        message('요청 결과를 확인해 주세요',explain(e) + ' 새 요청은 보내지 않아요. 사용량이 생겼을 수 있어요.',
          (r && r.receipt) || e.receipt, !e.rejected && task);
      }
    }
    function draw(p, team, color) {
      const li = tag('li','panel'), first = p.chars[0];
      const description = bgName[p.bg] + ' · ' + cams[p.cam] + ' · ' +
        p.chars.map(v=>faceName[v.expr] + ' ' + whoName[v.who]).join(', ');
      let svg;
      try { if (art) svg = art.render(p,/^#[0-9a-f]{6}$/i.test(color) ? color : '#485568'); } catch (_) {}
      if (svg) {
        svg.setAttribute('role','img'); svg.setAttribute('aria-label',team + ' · ' + description);
        li.append(svg);
      } else li.append(tag('p','missing','그림 없음 · ' + description));
      const text = p.lines[0], bubble = tag('blockquote','balloon ' + first.side + (text.length>16 ? ' long' : ''),text);
      bubble.setAttribute('aria-label',whoName[first.who] + '의 대사'); li.append(bubble); return li;
    }
    function response(ep) {
      const wrap = tag('section','reply'), choices = tag('div','choices'), display = tag('div');
      display.setAttribute('aria-live','polite');
      const actor = whoName[ep.panels[3].chars[0].who];
      const warm = ['kindness','pride','relief','reunion','promise','nostalgia','hope'].includes(ep.tag);
      const options = warm ? [
        ['이 순간을 오래 기억하죠.', '감독이 간직하고 싶은 한 장면', '마지막 컷의 여운을 따라 감독도 잠시 발걸음을 멈췄다.'],
        ['다음엔 다 같이 웃읍시다.', '다음 장면엔 모두 함께', '감독이 다음 이야기의 주인공으로 모두를 초대했다.']
      ] : [
        ['마지막 말은 인정합니다.', '감독도 고개를 끄덕인 한마디', '마지막 컷에서 ' + actor + '의 말에 감독이 두 손을 들었다.'],
        ['제 대답은 다음 편에서요.', '아직 끝나지 않은 뒷이야기', '감독은 대답을 아꼈다. 다음 편을 기다릴 이유가 하나 늘었다.']
      ];
      wrap.append(tag('h2','','감독 한마디'),tag('p','minor','답을 골라 ' + c.targetName + '의 반응을 미리 보세요. 게임에는 반영되지 않아요.'),choices,display);
      const buttons = [];
      function show(i, kept) {
        const choice = i ? 'B' : 'A', answer = {choice,headline:options[i][1],text:'〈' + ep.title + '〉 ' + options[i][2]};
        buttons.forEach((b,k)=>{ b.setAttribute('aria-pressed',String(i === k)); b.disabled = !!ep.follow?.published; });
        const box = tag('div','preview');
        const f = kept ? ep.follow : answer;
        box.append(tag('b','',c.targetName + (f.published ? ' · 다음 호에 실림' : ' · 다음 호 미리보기')),
          tag('h3','',f.headline),tag('p','',f.text));
        if (kept) box.append(label(f.published ? '에펨툰 속 감독 답변' : '이 답을 남겼어요. 발행 전까지 바꿀 수 있어요.','check','minor'));
        else {
          const send = button('이 답으로 남기기',async () => {
            buttons.forEach(b=>{b.disabled=true;}); send.disabled=true;
            try {
              if (!current(c)) throw problem(stale);
              const updated = await store.choose(c,ep.id,answer);
              saved.forEach(v=>{v.follow=updated.follow;});
              if (host.isConnected && ep === viewing) { show(i,true); buttons[i].focus({preventScroll:true}); }
            } catch (e) {
              buttons.forEach(b=>{b.disabled=false;}); send.disabled=false;
              box.append(tag('p','notice',explain(e)));
            }
          },'primary','check');
          box.append(send);
        }
        display.replaceChildren(box);
      }
      options.forEach(([text],i)=>{
        const b = button(text,()=>show(i,ep.follow?.choice===(i?'B':'A')));
        b.setAttribute('aria-pressed','false'); choices.append(b); buttons.push(b);
      });
      if (ep.follow) show(ep.follow.choice==='B'?1:0,true);
      return wrap;
    }
    function read(ep) {
      clear('read'); viewing = ep;
      const layout = tag('div','layout'), rail = tag('aside','rail'), sheet = tag('article','sheet');
      const head = tag('div','bar');
      head.append(brand(),tag('span','volume','VOL. ' + String(ep.serial).padStart(2,'0')),button('원문',close,'mobile plain','back'));
      const source = tag('div','source');
      source.append(label(c.source,'paper'),tag('h3','',ep.team),tag('p','',c.headline));
      const actions = tag('div','saved'), title = tag('label','','다시 보기 · 0토큰');
      title.htmlFor = 'edition'; actions.append(title);
      const select = tag('select'); select.id = title.htmlFor;
      saved.forEach((it,i)=>{
        const o = tag('option','',it.serial + '판 · ' + it.title); o.value=String(i); o.selected=it.id===ep.id; select.append(o);
      });
      select.addEventListener('change',()=>read(saved[Number(select.value)])); actions.append(select);
      const task = pending(c);
      if (task) actions.append(button('기존 요청 결과 확인',()=>status(task),'make','paper'));
      else if (enabled(c) && !artError) actions.append(button('AI로 새 판 만들기',preview,'make','pen'));
      else actions.append(tag('p','minor',artError || '새 판은 AI 연결 시 사용'));
      const steps = tag('nav','toc'); steps.setAttribute('aria-label','컷 바로 가기');
      const foot = tag('div','foot'); foot.append(receipt(ep.receipt,true),button('원문으로',close,'','back'));
      rail.append(head,source,actions,steps,foot);
      const top = tag('div','top'), byline = tag('div','title');
      top.append(label(c.source,'paper'),tag('span','',ep.team));
      byline.append(tag('h1','',ep.title),label('저장됨 · ' + ep.serial + '판','save','minor'));
      const panels = tag('ol','panels'), reply = response(ep);
      const items = ep.panels.map(p=>draw(p,ep.team,ep.color));
      panels.append(...items);
      const fact = (ep.fact || '기사 기록') + '  /  인물의 말과 장면은 각색입니다.';
      sheet.append(top,byline,panels,tag('p','credit',fact),reply,receipt(ep.receipt,true),button('원문으로',close,'bottom','back'));
      const nav = [], targets = items.concat(reply);
      function activate(i) { nav.forEach((n,j)=>n.setAttribute('aria-current',String(i===j))); }
      targets.forEach((el,i)=>{
        const btn = button(i===4 ? '감독 한마디' : bgName[ep.panels[i].bg],()=>{
          el.scrollIntoView({block:'start'}); activate(i);
          if (i===4) reply.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
        });
        btn.prepend(i===4 ? icon('bubble') : tag('b','','0'+(i+1))); steps.append(btn); nav.push(btn);
      });
      layout.append(rail,sheet); dlg.append(layout); sheet.tabIndex = 0;
      sheet.focus({preventScroll:true}); activate(0);
      observer = new IntersectionObserver(() => {
        const y = sheet.getBoundingClientRect(), point = y.top+y.height*.38;
        let i = targets.findIndex(n=>n.getBoundingClientRect().bottom>point);
        if (reply.getBoundingClientRect().bottom <= y.bottom + 2) i=4;
        if (i>=0) activate(i);
      },{root:sheet,threshold:[0,.15,.35,.65,.9,1]});
      targets.forEach(n=>observer.observe(n));
    }
    dlg.addEventListener('keydown',e=>{
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) cancel(); }
      if (e.repeat && (e.key==='Enter' || e.key===' ')) e.preventDefault();
    });
    dlg.addEventListener('cancel',e=>{e.preventDefault(); cancel();});
    dlg.addEventListener('click',e=>e.stopPropagation());
    window.addEventListener('popstate',close);
    dlg.showModal();
    const first = waiting(false);
    (async()=>{
      try {
        saved = await store.list(c);
        if (!alive(first)) return;
        try { art = await pack(); } catch(e) { artError = explain(e); }
        if (!alive(first)) return;
        if (!current(c)) throw problem(stale);
        const task = pending(c);
        if (saved.length) {
          if (task && saved.some(ep => ep.receipt.id === task.id)) pending(c,null);
          return read(saved[0]);
        }
        if (task) return message('확인 중인 요청이 있어요','같은 요청의 결과만 확인합니다. 새 사용량은 생기지 않아요.',null,task);
        if (artError) throw problem(artError);
        await preview();
      } catch(e) { if (alive(first)) message('네 컷을 열 수 없어요',explain(e)); }
    })();
  }
  Y.toon4 = Object.freeze({open});
})(window.YG);
