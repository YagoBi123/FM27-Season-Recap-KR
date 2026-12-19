/* 팀 › 이적시장 › 우리 거래. Read only the visible arrivals, never the club's overall expenditure. */
(function () {
  'use strict';
  var Y = window.YG, esc = Y.esc;

  function price(n, rate) {
    if (rate) return Y.mods.warroom.displayMoney(n, rate);
    // Preserve the decimals on both sides of the calculation (e.g. £12M + £8.5M).
    if (n >= 1e6 && n % 1000 === 0) return '£' + n / 1e6 + 'M';
    if (n >= 1000 && n % 1000 === 0) return '£' + n / 1000 + 'K';
    return '£' + n.toLocaleString('en-GB');
  }
  function calculate(d) {
    var m = d.market || {}, rate = Y.mods.warroom.displayRate(m);
    // LiveHub.BuildMarket includes paid loans. A zero on a loan is not evidence of a free deal.
    var rows = (m.arrivals || []).filter(function (t) { return t && t.player; }).map(function (t) {
      var n = typeof t.amount === 'string' || typeof t.amount === 'number' ? +t.amount : 0;
      var amount = Number.isFinite(n) && n > 0 ? n : 0, label = String(t.fee || '').trim();
      var loan = !!t.loan, free = !loan && !amount && (t.free || /^(자유 이적|자유 계약|자유계약)$/.test(label));
      var term = loan ? '임대료' : '이적료', shown = /[1-9]/.test(label) ? label : '';
      var r = { name: t.player, club: t.club || '이전 구단 미확인', date: String(t.date || '').slice(0, 10),
        kind: loan ? '임대' : free ? '자유 계약' : '완전 이적', term: term, amount: amount };
      if (amount) {
        r.fee = shown || price(amount, rate);
        r.note = term + '가 적혀 있어요.';
        r.tip = '확인된 ' + term + '는 ' + r.fee + '예요. 이 금액을 합계에 넣어요.';
      } else if (free) {
        r.fee = '없음';
        r.note = '이적료 없이 합류했어요.';
        r.tip = '자유 계약이라 이전 구단에 낸 이적료가 없어요. 주급과 계약금은 별도예요.';
      } else if (shown) {
        r.fee = shown;
        r.note = '표시 금액만 있어요.';
        r.tip = '원래 금액을 확인할 수 없어 합계에서 빼요.';
      } else {
        r.fee = '미확인';
        r.note = term + '를 알 수 없어요.';
        r.tip = term + '가 비어 있어요. 무료인지 알 수 없어 이적료 합계에서 빼요.';
      }
      return r;
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    var paid = rows.filter(function (r) { return r.amount > 0; });
    var sum = paid.reduce(function (n, r) { return n + r.amount; }, 0);
    // Use the game's own won conversion only for an untruncated list. At 40 the API may withhold more rows.
    var won = rows.length < 40 && rows.length === (m.arrivals || []).length && /원/.test(m.arrivalsTotal)
      && rows.every(function (r) { return r.amount ? /원/.test(r.fee) : !/[1-9]/.test(r.fee); });
    return { rows: rows, paid: paid, total: sum, label: paid.length ? (won ? m.arrivalsTotal : price(sum, rate)) : '' };
  }
  function mark(r) {
    var cls = r.fee === '없음' ? 'free' : r.fee === '미확인' ? 'unknown' : '';
    return '<b class="' + cls + '">' + esc(r.fee) + '</b>';
  }
  function who(r, short) {
    return esc(r.club) + (r.date ? '　·　' + esc(r.date.slice(short ? 5 : 0).replace(/-/g, '.')) : '');
  }
  function row(r, i) {
    return '<tr data-fee-index="' + i + '"' + (i ? '' : ' class="chosen"') + '><td><button type="button" aria-pressed="' + !i
      + '" aria-controls="wr-detail">' + esc(r.name) + '</button><small>' + who(r, true) + '</small></td>'
      + '<td>' + r.kind + '</td><td>' + mark(r) + '</td><td>' + r.note + '</td></tr>';
  }
  function detail(r) {
    return '<div class="fr-photo"><span>' + who(r, false) + '</span><strong>' + esc(r.name) + '</strong></div>'
      + '<div class="fr-line">계약<b>' + r.kind + '</b></div><div class="fr-line">' + r.term + mark(r) + '</div><p>' + esc(r.tip) + '</p>';
  }
  function summary(book, expanded) {
    if (!book.paid.length) return '이 명단에서 합계에 넣을 금액이 없어요.';
    var total = '<b class="unknown">' + esc(book.label) + '</b>';
    if (!expanded) return '이 명단에서 금액이 확인된 영입만 더하면 ' + total + '예요.';
    return book.paid.map(function (r) { return esc(r.name) + ' ' + esc(r.fee); }).join(' + ')
      + ' = ' + total + '　·　' + book.paid.length + '건을 더했어요.';
  }
  function open(d, first) {
    var book = calculate(d);
    if (!book.rows.length || document.getElementById('wr-fees')) return false;
    var box = document.createElement('dialog');
    box.id = 'wr-fees';
    box.setAttribute('aria-labelledby', 'wr-fee-title');
    box.innerHTML = '<div class="fr-head"><div>팀　/　이적시장' + (d.season ? '　/　' + esc(d.season) : '')
      + '<strong id="wr-fee-title">영입 내역에서 이적료 읽기</strong></div>'
      + (first ? '<span>첫 이적시장</span>' : '') + '<button type="button" data-fr-close aria-label="닫기">×</button></div>'
      + '<div class="fr-grid"><div class="fr-list"><div class="fr-caption"><b>이번 시즌 영입　' + book.rows.length + '명</b>최근순</div>'
      + '<div class="fr-scroll"><table aria-label="이번 시즌 영입"><thead><tr><th>선수 · 이전 구단</th><th>계약</th><th>이적료</th><th>읽는 법</th></tr></thead>'
      + '<tbody>' + book.rows.map(row).join('') + '</tbody></table></div>'
      + '<div class="fr-hint">선수 이름을 누르면 해당 거래의 계산 기준이 옆에 보여요.</div></div>'
      + '<div id="wr-detail" aria-live="polite">' + detail(book.rows[0]) + '</div></div>'
      + '<div class="fr-actions"><div id="wr-total" aria-live="polite">' + summary(book, false) + '</div>'
      + (book.paid.length ? '<button type="button" aria-controls="wr-total" aria-expanded="false">합계 보기</button>' : '')
      + '<button type="button" data-fr-close class="fr-ok">확인했어요</button></div>';
    box.addEventListener('click', function (e) {
      var tr = e.target.closest('[data-fee-index]'), b = e.target.closest('button');
      if (tr) {
        var prev = box.querySelector('.chosen');
        prev.classList.remove('chosen');
        prev.querySelector('button').setAttribute('aria-pressed', 'false');
        tr.classList.add('chosen');
        tr.querySelector('button').setAttribute('aria-pressed', 'true');
        box.querySelector('#wr-detail').innerHTML = detail(book.rows[+tr.dataset.feeIndex]);
      } else if (b && b.hasAttribute('aria-expanded')) {
        var expanded = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(expanded));
        b.textContent = expanded ? '계산 접기' : '합계 보기';
        box.querySelector('#wr-total').innerHTML = summary(book, expanded);
      } else if (b && b.hasAttribute('data-fr-close')) box.close();
    });
    box.addEventListener('close', function () { box.remove(); }, { once: true });
    document.body.appendChild(box);
    box.showModal();
    return true;
  }
  Y.mods.feeread = { open: open, calculate: calculate, summary: summary };
})();
