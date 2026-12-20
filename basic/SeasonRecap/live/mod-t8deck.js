/* A one-card preview uses the same scoring function as the season deck. No wallet writes. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.t8deck) return;
  const esc = Y.esc;
  const style = () => Y.esCss('t8DeckCss','v6-t8deck.css');
  const known = c => c && c.k && c.n && c.ovr > 0 && c.t !== 'shame' && Y.CARD_T[c.t] && !Y.CARD_T[c.t].unk;
  const same = (a,b) => a.n === b.n || (a.id != null && b.id != null && String(a.id) === String(b.id));
  const valid = (B,sl,c) => known(c) && c.k !== sl.c.k && B.okFor(sl,c) &&
    !B.slots.some(x => x.id !== sl.id && x.c && same(x.c,c));
  function elig(B) {
    return B.slots.filter(sl => known(sl.c) && B.pool.some(c => valid(B,sl,c)));
  }
  const code = sl => Y.posName(sl.pos) || sl.pos || '–';
  const option = (v,active,label) => '<option value="' + esc(v) + '"' + (v === active ? ' selected' : '') + '>' + esc(label) + '</option>';
  const diff = (before,after) => after > before ? 't8d-plus' : after < before ? 't8d-minus' : '';
  const kind = c => Y.CARD_T[c.t].ko;
  const until = b => b.nextAt ? ({A:'S',B:'A',C:'B',D:'C'})[b.grade] + '까지 ' + (b.nextAt - b.score) + '점' : '최고 등급';

  // Show a squad number only when the current squad identifies the player. Hall cards have no archived shirt number.
  function shirt(d,c,i,past) {
    const p = !past && (d.squad || []).find(x => c.id != null && x.id === c.id);
    const no = p && /^[1-9]\d?$/.test(p.number) ? p.number : '';
    const col = c.club === d.club && /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#52637f';
    const initials = c.n.split(/\s+/).map(w => w[0]).slice(0,2).join('').toUpperCase();
    const path = 'M69 11 35 22Q28 24 23 34L5 77 39 94 48 76 46 166Q100 176 154 166L152 76 161 94 195 77 177 34Q172 24 165 22L131 11Q100 21 69 11Z';
    return '<svg class="t8d-shirt" viewBox="0 0 200 180" aria-hidden="true"><defs>' +
      '<clipPath id="t8d-cut' + i + '"><path d="' + path + '"/></clipPath>' +
      '<linearGradient id="t8d-h' + i + '"><stop stop-opacity=".5"/><stop offset=".22" stop-opacity="0"/><stop offset=".265" stop-opacity=".45"/>' +
      '<stop offset=".37" stop-color="white" stop-opacity=".19"/><stop offset=".53" stop-opacity=".12"/><stop offset=".71" stop-opacity="0"/>' +
      '<stop offset=".75" stop-opacity=".35"/><stop offset=".86" stop-color="white" stop-opacity=".12"/><stop offset="1" stop-opacity=".5"/></linearGradient>' +
      '<linearGradient id="t8d-v' + i + '" x2="0" y2="1"><stop stop-color="white" stop-opacity=".57"/><stop offset=".22" stop-opacity=".12"/>' +
      '<stop offset=".65" stop-opacity=".24"/><stop offset="1" stop-opacity=".6"/></linearGradient></defs>' +
      '<g clip-path="url(#t8d-cut' + i + ')"><path d="' + path + '" fill="' + col + '"/>' +
      '<path d="M36 17 57 10 63 174 42 174ZM70 7H90V174H72ZM110 7H130L128 174H110ZM143 10 164 17 158 174 137 174Z" fill="#f3ae40"/>' +
      '<path d="M0 66 44 88M156 88 200 66M34 27 68 16M132 16 166 27" stroke="#ffd679" stroke-width="5"/>' +
      '<path d="M68 10Q100 32 132 10" stroke="#341922" stroke-width="11" fill="none"/>' +
      '<path d="' + path + '" fill="url(#t8d-h' + i + ')"/><path d="' + path + '" fill="url(#t8d-v' + i + ')" stroke="#ffecca" stroke-width="2"/>' +
      '<path d="M51 96 61 146 48 117M153 116 137 149 149 110M52 161 112 151 64 163" fill="#0003"/>' +
      '<text x="100" y="' + (no ? 127 : 106) + '" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="' + (no ? 80 : 32) +
      '" stroke="#171018" stroke-width="5" paint-order="stroke" fill="#fff">' + esc(no || initials) + '</text></g></svg>';
  }
  function card(d,c,i,val,past) {
    const rar = Y.CARD_T[c.t].rar;
    return '<span class="t8d-card" data-rarity="' + rar + '"><span class="t8d-art">' + shirt(d,c,i,past) +
      '<b class="t8d-ovr">' + (+val) + (past ? '' : '<small>' + esc(c.pos || '') + '</small>') + '</b>' +
      '<span class="t8d-person"><b>' + esc(c.n) + '</b><small>' + esc(kind(c)) +
      ' <em aria-label="희귀도 ' + rar + '">' + '★'.repeat(rar) + '</em></small></span></span></span>';
  }

  function snapshot(d,cards,D,slot,key,before = Y.deckBuild(d,cards,D)) {
    const id = Y.deckId(d), sl = before.slots[slot];
    if (d.archive || !known(sl?.c) || before.slots.length !== 11) return null;
    const pick = before.pool.find(c => c.k === key && valid(before,sl,c));
    if (!pick) return null;
    // Only the chosen slot will be pinned in storage. Simulate both the frozen eleven and the resulting auto-fill.
    const frozen = {}, entry = D.decks[id] || {}, picks = {...entry.picks};
    before.slots.forEach(x => { if (x.c) frozen[x.id] = x.c.k; });
    for (const i of Object.keys(picks)) if (picks[i] === key) delete picks[i];
    frozen[slot] = picks[slot] = key;
    const build = p => Y.deckBuild(d,cards,{decks:{[id]:{picks:p}}});
    const fixed = build(frozen), auto = build(picks);
    if (fixed.slots[slot]?.c?.k !== key || auto.slots[slot]?.c?.k !== key) return null;
    const changed = auto.slots.filter(x => x.id !== slot && x.c?.k !== fixed.slots[x.id]?.c?.k);
    const signature = b => [b.score,b.ovr,b.syn.filter(s => s.on).map(s => [s.id,s.name,s.pts]),
      b.slots.map(x => [code(x),x.c?.k,x.c && b.val(x.c)])];
    const stamp = JSON.stringify([Y.careerKey(d,'deck'),id,signature(before),signature(fixed),signature(auto)]);
    return {before, fixed, auto, changed, stamp, pick, sl, id, entry, picks};
  }

  function comparison(b,a) {
    const row = (title,x,y,prefix) => '<div class="t8d-row"><span>' + title + '</span><b>' + prefix + x + '</b><span>→</span>' +
      '<b class="' + diff(x,y) + '">' + prefix + y + '</b></div>';
    const active = a.syn.filter(s => s.on), prior = b.syn.filter(s => s.on);
    const change = (to,from,sign) => to.filter(s => !from.some(t => t.id === s.id)).map(s =>
      '<div class="t8d-syn ' + (sign === '+' ? 't8d-plus' : 't8d-minus') + '"><span>' + esc(s.icon + ' ' + s.name) +
      '</span><b>' + (sign === '+' ? '발동 ' : '해제 ') + sign + s.pts + '</b></div>').join('');
    return row('팀 평균',b.ovr,a.ovr,'') + row('시너지',b.bonus,a.bonus,'+') +
      '<div class="t8d-score">' + row('덱 점수',b.score,a.score,'') + '</div>' +
      '<div class="t8d-ranks"><span><b>' + b.grade + '</b>' + until(b) + '</span>→<span><b>' + a.grade + '</b>' + until(a) + '</span></div>' +
      (change(active,prior,'+') + change(prior,active,'−') || '<div class="t8d-syn">시너지는 그대로예요.</div>');
  }

  function swapView(ctx,D,B,slots) {
    style();
    const {d,v,cards} = ctx;
    const slot = slots.find(sl => sl.id === v.slot) || slots.find(sl => !sl.c.kp) || slots[0];
    if (!slot) return '';
    const seen = new Set();
    const candidates = B.pool.filter(c => valid(B,slot,c)).sort((a,b) =>
      (+!!B.used[a.n] - +!!B.used[b.n]) || B.val(b)-B.val(a) || B.rar(b)-B.rar(a)).filter(c => {
        const key = JSON.stringify([c.n,c.t,c.pos,B.val(c)]);
        if (c.k === v.key) return true;
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
    const pick = candidates.find(c => c.k === v.key) || candidates[0];
    const snap = snapshot(d,cards,D,slot.id,pick.k,B);
    if (!snap) return '';
    v.slot = slot.id; v.key = pick.k; v.stamp = snap.stamp;
    const review = v.review === snap.stamp && snap.changed.length;
    const extra = review ? '<div class="t8d-warn">자동 정렬로 다른 자리도 바뀌어요. 다시 확인해 주세요.' +
      snap.changed.map(x => '<div>' + esc(code(x) + ' · ' + (snap.fixed.slots[x.id].c?.n || '빈자리') + ' → ' + (x.c?.n || '빈자리')) + '</div>').join('') + '</div>' : '';
    const selector = (title,k,list) => '<label>' + title + '<select data-t8d="' + k + '" class="t8-select">' + list + '</select></label>';
    return '<div class="t8d-swap"><div class="t8d-pair">' +
      '<div>' + selector('현재 자리','slot',slots.map(sl => option(sl.id,slot.id,code(sl) + ' · ' + sl.c.n)).join('')) +
      card(d,slot.c,0,B.val(slot.c),false) + '</div><span aria-hidden="true">→</span><div>' +
      selector('교체 후보','pick',candidates.map(c => option(c.k,pick.k,c.n + ' · ' + B.val(c) + ' · ' + kind(c))).join('')) +
      card(d,pick,1,B.val(pick),false) + '</div></div>' +
      '<div class="t8-panel t8d-summary"><div class="t8-title">' + (review ? '자동 정렬 결과' : '교체 미리보기') + '</div>' +
      comparison(B,review ? snap.auto : snap.fixed) + extra + '</div></div>' +
      '<div class="t8d-footer"><div class="t8-sub">' + (review ? '교체한 자리만 고정해요.' : '다른 열 자리는 고정해서 비교해요.') +
      ' 별은 카드 희귀도예요.</div><div class="t8-actions"><button type="button" class="t8-btn" data-t8d="cancel">취소</button>' +
      '<button type="button" class="t8-btn t8-main" data-t8d="apply">' + (review ? '자동 정렬로 적용' : '덱에 적용') + '</button></div></div>';
  }
  function bindSwap(ctx) {
    const {v,root} = ctx, el = k => root.querySelector('[data-t8d="' + k + '"]');
    if (!el('apply')) return;
    el('slot').onchange = e => { v.slot = +e.target.value; v.key = v.review = null; ctx.refresh(); };
    el('pick').onchange = e => { v.key = e.target.value; v.review = null; ctx.refresh(); };
    el('cancel').onclick = () => ctx.close();
    el('apply').onclick = () => {
      const d = Y.state.data;
      const D = d && Y.deckAll(d);
      const now = d && snapshot(d,Y.cardsAll(d),D,v.slot,v.key);
      if (!now) { el('apply').disabled = true; ctx.say('덱이나 후보가 달라졌어요. 다시 열어 주세요.'); return; }
      if (now.stamp !== v.stamp) {
        v.review = null; ctx.refresh(); ctx.say('덱이 바뀌었어요. 새 점수를 확인해 주세요.'); return;
      }
      if (now.changed.length && v.review !== now.stamp) {
        v.review = now.stamp; ctx.refresh(); return;
      }
      D.decks[now.id] = {...now.entry,picks:now.picks};
      if (!Y.saveJson(Y.careerKey(d,'deck'),D)) { ctx.say('덱을 저장하지 못했어요. 저장 공간을 확인해 주세요.'); return; }
      Y.state.deckPick = null;
      ctx.close();
      if (Y.state.view === 'deck') Y.renderDeck(d);
      Y.toast('🃏','시즌 덱을 바꿨어요', now.pick.n + ' · ' + now.auto.score + '점 ' + now.auto.grade,'deck');
    };
  }

  // Only complete past decks with one unambiguous slot and two same-season alternatives are playable.
  function quizzes(d,cards,hall) {
    const pools = new Map(), sets = [], year = parseInt(d.season,10);
    for (const c of cards.list || []) {
      if (!known(c) || !c.club || !c.sea || !c.pos) continue;
      const key = c.club + '|' + c.sea;
      if (!pools.has(key)) pools.set(key,[]);
      pools.get(key).push(c);
    }
    for (const h of hall.slice().reverse()) {
      if (!h?.club || !(parseInt(h.season,10) < year) || !Array.isArray(h.cards) || h.cards.length !== 11) continue;
      const team = h.cards, key = h.club + '|' + h.season;
      if (h.id !== key || !pools.has(key) || sets.some(s => s.h.id === key)) continue;
      if (team.some(c => !known(c) || !c.slot || !c.pos || c.sea !== h.season || c.club !== h.club ||
        team.some(other => other !== c && same(c,other)))) continue;
      const bench = pools.get(key).filter(c => !team.some(x => same(x,c) || x.k === c.k));
      const questions = [];
      if (bench.length < 2) continue;
      for (const c of team) {
        if (team.some(x => x !== c && x.slot === c.slot)) continue;
        const choices = [c];
        const available = bench.filter(x => !!x.kp === !!c.kp);
        available.sort((a,b) => +(b.pos === c.pos) - +(a.pos === c.pos) ||
          Math.abs(a.ovr - c.ovr) - Math.abs(b.ovr - c.ovr));
        for (const x of available) {
          if (!choices.some(y => same(y,x) || y.k === x.k)) choices.push(x);
          if (choices.length === 3) break;
        }
        if (choices.length < 3) continue;
        choices.sort((a,b) => Y.seedOf(c.k + '|' + a.k) - Y.seedOf(c.k + '|' + b.k));
        questions.push({target:c, choices});
      }
      if (questions.length) sets.push({h,questions});
    }
    return sets;
  }

  function quizView(ctx,sets) {
    style();
    const {v,d} = ctx;
    const set = sets.find(s => s.h.id === v.hall) || sets[0];
    if (!set) return '';
    const {h,questions} = set;
    v.hall = h.id; v.round = (v.round || 0) % questions.length;
    const {target,choices} = questions[v.round], solved = v.answer != null;
    const correct = choices.findIndex(c => c.k === target.k);
    const slots = h.cards.map(c => {
      const hidden = c.k === target.k;
      return '<li' + (hidden ? ' class="t8d-secret"' : '') + '><b>' + esc(c.slot) + '</b><span>' +
        (hidden && !solved ? '?' : esc(c.n)) + '</span></li>';
    }).join('');
    const season = sets.map(s => option(s.h.id,h.id,s.h.season + ' · ' + s.h.club)).join('');
    const feedback = !solved ? '세 장 가운데 한 장을 골라 주세요.' :
      (v.answer === correct ? '맞혔어요! ' : '아쉬워요. ') + esc(target.n) + '의 ' + esc(kind(target)) + ' 카드였어요.';
    return '<div class="t8d-quiz"><div class="t8-panel t8d-list">' +
      '<label>내 시즌 덱<select class="t8-select" data-t8d="season">' + season + '</select></label>' +
      '<ol>' + slots + '</ol></div><div class="t8d-question"><div class="t8-title">내 시즌 덱에서 <span class="t8-num">' +
      esc(target.slot) + '</span> 자리에 둔 카드는 무엇일까요?</div>' +
      '<div class="t8d-picks">' + choices.map((c,i) => {
        const flag = i === correct ? '정답' : v.answer === i ? '내 선택' : '';
        return '<button type="button" data-t8d-answer="' + i + '"' + (solved ? ' disabled' : '') + '>' +
          card(d,c,i,c.ovr,true) + '<span class="' + (solved && correct === i ? 't8d-plus' : '') + '">' +
          (solved ? flag : (i+1) + '번') + '</span></button>';
      }).join('') + '</div><div class="t8d-footer"><div role="status">' + feedback + '</div>' +
      (solved ? '<button type="button" class="t8-btn t8-main" data-t8d="next">' +
        (questions.length > 1 ? '다음 문제' : '다시 풀기') + '</button>' : '') + '</div></div></div>';
  }
  function bindQuiz(ctx) {
    const {v,root} = ctx;
    const season = root.querySelector('[data-t8d="season"]');
    if (!season) return;
    season.onchange = e => { v.hall = e.target.value; v.round = 0; v.answer = null; ctx.refresh(); };
    root.querySelectorAll('[data-t8d-answer]').forEach(button => {
      button.onclick = () => { v.answer = +button.dataset.t8dAnswer; ctx.refresh(); };
    });
    const next = root.querySelector('[data-t8d="next"]');
    if (next) next.onclick = () => { v.round++; v.answer = null; ctx.refresh(); };
  }

  function items({d,cards,v}) {
    const items = [];
    if (!d?.club || !d.season || !cards?.list?.length) return items;
    const D = Y.deckAll(d);
    if (!d.archive) {
      const B = Y.deckBuild(d,cards,D), slots = B.slots.length === 11 ? elig(B) : [];
      const requested = v?.slot != null && slots.find(sl => sl.id === v.slot);
      if (slots.length && (v?.slot == null || (requested && (v.key == null ||
        B.pool.some(c => c.k === v.key && valid(B,requested,c)))))) {
        items.push({id:'swap',render:ctx => swapView(ctx,D,B,slots),bind:bindSwap});
      }
    }
    const sets = quizzes(d,cards,D.hall);
    if (sets.length) items.push({id:'quiz',render:ctx => quizView(ctx,sets),bind:bindQuiz});
    return items;
  }
  Y.mods.t8deck = {items};
})(window.YG);
