/* 화면 보여 주고 묻기 (jacob 12-24 "5"): paste (Ctrl+V) one FM screenshot into 비서와 대화. The page makes it small, the
   manager's own AI reads it, and what it read is shown so a wrong number can be corrected. Only for an AI that reads pictures.
   The picture is never kept: not on disk by the page, not in the chat history. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.shot) return;
  const esc = Y.esc, SIDE = 1400, thumbs = {};
  let pend = null;   // { data, thumb }
  const A = () => Y.mods.ai, sees = d => !!(A() && A().sees && A().sees(d));
  function css() {
    if (document.getElementById('shtCss')) return;
    const e = document.createElement('style'); e.id = 'shtCss';
    e.textContent = `.sht-p{display:flex;align-items:center;gap:10px;padding:8px 18px 0;font-size:13px;color:var(--muted)}.sht-p img{height:52px;max-width:140px;object-fit:cover;border-radius:4px;border:1px solid var(--line)}.sht-p button,.sht button{all:unset;cursor:pointer;text-decoration:underline;text-underline-offset:3px;font-size:13px;color:var(--ink)}
.cc-in .sht-b{background:transparent;border:1px solid var(--line);color:var(--ink);border-radius:8px;padding:0 13px;font:inherit;font-size:14px;cursor:pointer;white-space:nowrap}.sht-p button:focus-visible,.sht button:focus-visible,.sht-b:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.cc-m.me .sht-t{display:block;margin:0 0 6px auto;max-width:220px;max-height:130px;border-radius:6px}.sht{margin:10px 0;padding:10px 12px;border:1px solid var(--line);border-radius:8px}.sht h5{margin:0 0 7px;font-size:13px;color:var(--muted);font-weight:600}.sht-v{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:9px}
.sht-v>*{display:inline-flex;gap:6px;align-items:center;background:var(--soft);border:1px solid var(--line);border-radius:4px;padding:2px 8px;font-size:13px}.sht-v b{font-variant-numeric:tabular-nums}.sht-v input{width:44px;padding:1px 4px;border:1px solid var(--acc);border-radius:3px;background:var(--panel);color:var(--ink);font:inherit}
.sht table{width:100%;border-collapse:collapse;font-size:14px;margin-top:10px;font-variant-numeric:tabular-nums}.sht :is(th,td){padding:6px 0;text-align:right;border-top:1px solid var(--line)}.sht th{border:0;color:var(--muted);font-weight:500;font-size:12px}.sht :is(th,td):first-child{text-align:left}.sht td.up{color:var(--ok);font-weight:600}`;
    document.head.appendChild(e);
  }
  function small(file, done) {
    const u = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(u); done(null); };
    im.onload = () => {
      URL.revokeObjectURL(u);
      const cut = (side, q) => { const k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
      let s = cut(SIDE, .86); if (s.length > 1e6) s = cut(SIDE, .6); if (s.length > 1.3e6) s = cut(1000, .6);
      done({ data: s.slice(s.indexOf(',') + 1), thumb: cut(440, .7) });
    };
    im.src = u;
  }
  function bar() {
    const ov = document.querySelector('.cc-ov'); if (!ov) return; const f = ov.querySelector('.cc-in'), old = ov.querySelector('.sht-p'), inp = f && f.querySelector('input:not([type=file])'); if (old) old.remove(); if (!f) return;
    inp.placeholder = pend ? '이 화면에서 무엇이 궁금하세요?' : '비서에게 무엇이든 물어보세요. FM 화면은 Ctrl+V로 붙여 넣어요';
    if (!pend) return;
    f.insertAdjacentHTML('beforebegin', '<div class="sht-p"><img alt="붙여 넣은 화면" src="' + pend.thumb + '"><span>질문을 적고 보내면 내 AI에게 이 그림도 함께 가요.</span><button type="button" data-sht="drop">빼기</button></div>');
  }
  function add(file) {
    const d = Y.state.data; if (!file) return;
    if (!sees(d)) { Y.toast('', '지금 고른 AI는 그림을 읽지 못해요', 'AI 고르기에서 Claude, ChatGPT(Codex), Gemini 중 하나를 고르면 돼요.'); return; }
    small(file, p => { if (!p) { Y.toast('', '그림을 읽지 못했어요', '화면을 다시 찍어 붙여 넣어 주세요.'); return; } pend = p; bar(); const i = document.querySelector('.cc-in input:not([type=file])'); if (i) i.focus(); });
  }
  function attach(ov) {
    css(); pend = null; const f = ov.querySelector('.cc-in'), d = Y.state.data; if (!f || !sees(d) || f.querySelector('.sht-b')) return;
    f.querySelector('button[type=submit]').insertAdjacentHTML('beforebegin', '<button type="button" class="sht-b" data-sht="pick" title="FM 화면을 찍은 그림을 골라요. Win+Shift+S로 찍고 Ctrl+V로 붙여 넣어도 돼요.">화면 넣기</button><input type="file" accept="image/*" hidden>');
    f.querySelector('input[type=file]').addEventListener('change', e => { add(e.target.files[0]); e.target.value = ''; });
    bar();
  }
  // Called when the question is sent: the picture goes with this one question only.
  function take(key) { const p = pend; pend = null; if (p) { thumbs[key] = p.thumb; bar(); } return p ? p.data : ''; }
  const mine = key => thumbs[key] ? '<img class="sht-t" alt="붙여 넣은 화면" src="' + thumbs[key] + '">' : '<small>붙여 넣은 화면 1장</small>';

  const vals = o => (o && o.read && Array.isArray(o.read.values) ? o.read.values : []).filter(v => v && v.name && v.v != null && String(v.v) !== '').slice(0, 40).map(v => ({ k: String(v.k || ''), n: String(v.name).slice(0, 24), v: String(v.v).slice(0, 14) }));
  let fix = '';
  function seen(d, o, id) {
    const V = vals(o); if (!V.length) return ''; css();
    const ed = fix === id, nm = String(o.read.name || '').slice(0, 40), p = o.vs && (d.squad || []).find(x => x.name === o.vs || Y.cleanName(x.name) === Y.cleanName(o.vs) || Y.lastName(x.name) === Y.lastName(String(o.vs)));
    const cmp = p && p.attrs ? V.filter(v => v.k && isFinite(+v.v) && p.attrs[v.k] != null).slice(0, 10) : [];
    return '<div class="sht" data-shtid="' + esc(id) + '"><h5>AI가 읽은 값' + (nm ? ' · ' + esc(nm) : '') + '</h5><div class="sht-v">' + V.map((v, i) => ed ? '<label>' + esc(v.n) + '<input maxlength="14" data-i="' + i + '" value="' + esc(v.v) + '"></label>' : '<span>' + esc(v.n) + ' <b>' + esc(v.v) + '</b></span>').join('') + '</div>'
      + (ed ? '<button type="button" data-sht="again">고친 값으로 다시 묻기</button> &nbsp; <button type="button" data-sht="close">그만두기</button>' : '<button type="button" data-sht="fix">틀린 값 고치기</button>')
      + (cmp.length > 1 ? '<table><thead><tr><th>능력치</th><th>' + esc(nm || '화면 속 선수') + '</th><th>' + esc(Y.lastName(p.name)) + '</th></tr></thead><tbody>' + cmp.map(v => { const a = +v.v, b = +p.attrs[v.k]; return '<tr><td>' + esc(v.n) + '</td><td' + (a > b ? ' class="up"' : '') + '>' + a + '</td><td' + (b > a ? ' class="up"' : '') + '>' + b + '</td></tr>'; }).join('') + '</tbody></table>' : '') + '</div>';
  }
  document.addEventListener('paste', e => {
    const ov = document.querySelector('.cc-ov'); if (!ov || !e.clipboardData || !Y.aiOn(Y.state.data)) return;
    const it = [...e.clipboardData.items].find(x => x.kind === 'file' && /^image\//.test(x.type)); if (!it) return;
    e.preventDefault(); add(it.getAsFile());
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-sht]'); if (!b) return; const k = b.getAttribute('data-sht'), box = b.closest('[data-shtid]'), id = box && box.getAttribute('data-shtid'), d = Y.state.data;
    if (k === 'pick') b.nextElementSibling.click(); else if (k === 'drop') { pend = null; bar(); }
    else if (k === 'fix') { fix = id; Y.ccDraw(); } else if (k === 'close') { fix = ''; Y.ccDraw(); }
    else if (k === 'again') {
      const p = A().get(d, id), V = p ? vals(p.o) : []; box.querySelectorAll('input[data-i]').forEach(i => { const v = V[+i.getAttribute('data-i')]; if (v) v.v = i.value.trim(); }); fix = '';
      Y.ccAsk(d, '화면에서 읽은 값을 고쳤어. 이 값으로 다시 답해 줘. ' + (p && p.o.read.name ? p.o.read.name + ': ' : '') + V.map(v => v.n + ' ' + v.v).join(', '));
    }
  });
  Y.mods.shot = { attach, take, mine, seen };
})();
