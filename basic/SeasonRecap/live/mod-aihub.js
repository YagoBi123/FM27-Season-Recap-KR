/* AI가 하는 일 한 장 (jacob 12-24 "6"): the first tab of AI 설정. Every place where the person's own AI writes, what one
   request costs, a switch for what runs by itself and a button that opens the rest. Nothing here asks the AI. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.aihub) return;
  const esc = Y.esc;
  // Tokens per request, measured on a real season (12-04). The three asked-for pieces below without a figure vary with the question.
  const AUTO = [
    ['paper', '신문 네 면', '클럽하우스 › 신문', 6000],
    ['art', '경기 기사와 다음 경기 예고', '클럽하우스 › 신문', 5000],
    ['chat', '팬 채팅 대사', '경기 중 팬 채팅', 3000],
    ['co', '비서 경기 대사', '경기 중 비서', 3000],
    ['toon', '신문 만평 말풍선', '클럽하우스 › 신문', 1000],
    ['room', '리그 팬 단톡방', '휴대폰 › 메시지, 방을 열었을 때', 3000]];
  if(Y.fresh7?.()) AUTO[1].splice(1,2,'경기마다 자동으로 쓰기','경기 기사와 다음 경기 예고');
  const ASK = [
    ['chat', '비서와 대화', '지난 경기를 찾아보고 답하고, 붙여 넣은 화면도 읽어요'],
    ['game', '경기 전 회의', '상대, 선발, 훈련, 이적시장을 한 장으로'],
    ['records', '내 기록표', '보고 싶은 기록을 말하면 표를 만들어요'],
    ['analysis', '경기 총평', '한 경기를 분석관이 글로 정리해요'],
    ['tactic', '전술 같이 짜기', '원하는 축구를 말하면 전술 초안을 줘요'],
    ['market', '이적 작전 메모', '예산과 급한 자리를 보고 순서를 정해요'],
    ['training', '훈련 코치', '이번 주에 무엇을 훈련할지 말해 줘요'],
    ['trophy@chron', '감독 연대기', '한 시즌을 책의 한 장처럼 써요']];
  const man = n => n >= 10000 ? '약 ' + (Math.round(n / 1000) / 10).toString().replace(/\.0$/, '') + '만' : '약 ' + Math.round(n / 1000) + '천';
  const LV = { off: '끄기', lite: '가볍게', normal: '보통', rich: '풍부하게' };

  function css() {
    if (document.getElementById('ahbCss')) return;
    const e = document.createElement('style'); e.id = 'ahbCss';
    e.textContent = `.ahb-sum{display:grid;grid-template-columns:repeat(3,minmax(0,auto));justify-content:space-between;gap:8px 24px;margin:4px 0 6px}
.ahb-sum b{display:block;font-size:20px;line-height:1.3}.ahb-sum span{font-size:13px;color:var(--muted)}
.as-ov .ahb h4{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:20px 0 4px;font-size:15px}.as-ov .ahb h4 small{font-size:12px;font-weight:500;color:var(--muted)}
.ahb-r{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.5fr) auto 84px;gap:2px 14px;align-items:center;min-height:44px;padding:5px 0;border-top:1px solid var(--line);font-size:14px}
.ahb-r>span{color:var(--muted);font-size:13px}.ahb-r>i{font-style:normal;white-space:nowrap;font-size:13px}.ahb-r>button,.ahb-r>label{justify-self:end}
.ahb-r button{white-space:nowrap;padding:5px 11px;font-size:13px}.ahb-two{grid-template-columns:minmax(0,1.1fr) minmax(0,1.5fr) 84px}
.ahb-sw{position:relative;display:block;width:42px;height:24px;cursor:pointer}.ahb-sw input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.ahb-sw u{display:block;height:100%;border-radius:12px;background:color-mix(in srgb,var(--ink) 30%,transparent)}.ahb-sw u:after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:9px;background:var(--panel)}
.ahb-sw input:checked+u{background:var(--ok)}.ahb-sw input:checked+u:after{left:21px}.ahb-sw input:focus-visible+u{outline:2px solid var(--acc);outline-offset:2px}.ahb-sw input:disabled,.ahb-sw input:disabled+u{cursor:default;opacity:.45}
.ahb-n{margin:0 0 4px;padding:10px 0 0;font-size:14px;line-height:1.6}.ahb-n button{margin-left:6px}.ahb .as-foot{margin-top:14px}
@media(max-width:700px){.ahb-sum{grid-template-columns:1fr 1fr}.ahb-r{grid-template-columns:minmax(0,1fr) auto 84px}.ahb-r>span{grid-column:1;grid-row:2}.ahb-r>i{grid-row:1/3}.ahb-r>button,.ahb-r>label{grid-row:1/3}.ahb-two{grid-template-columns:minmax(0,1fr) 84px}}`;
    document.head.appendChild(e);
  }
  const allowed = (lv, f) => lv === 'rich' || lv === 'normal' || lv === 'lite' && f === 'paper';
  function price(s, u) {
    if (s.using !== 'api') return ['추가 요금 없음', '구독으로 연결했어요. 사용 한도만 줄어요'];
    const p = (s.providers || []).find(x => x.id === s.provider);
    if (p && p.local) return ['요금 없음', '내 PC에서 돌아요. 그동안 PC가 바빠요'];
    const c = u.month && u.month.cost;
    return c != null ? ['약 ' + (u.currency === '₩' ? Math.round(c).toLocaleString() + '원' : '$' + c.toFixed(2)), '이번 달 요금 (적어 둔 단가 기준)'] : ['쓴 만큼 요금', '사용량 탭에 단가를 적으면 계산해요'];
  }
  // s = /api/ai/setup, u = /api/ai/usage. Both may still be on their way.
  function html(s, u) {
    css();
    if (!s || !u) return '<div class="as-load">불러오는 중…</div>';
    if (s.error) return '<p class="as-err">' + esc(s.error) + '</p>';
    const d = Y.state && Y.state.data, on = !!s.using, L = Y.aiLevel ? Y.aiLevel(d) : { lv: 'normal', feats: {} };
    const runs = f => on && allowed(L.lv, f) && !!L.feats[f];
    const sum = AUTO.reduce((t, f) => t + (runs(f[0]) ? f[3] : 0), 0), pay = on ? price(s, u) : null;
    const wait = on && AUTO.some(f => !allowed(L.lv, f[0]));
    const head = !on
      ? '<p class="ahb-n">아직 연결한 AI가 없어요. 없어도 모든 화면이 미리 만든 글로 나와요. 연결하면 아래 일을 내 AI가 맡아요. <button type="button" class="primary" data-as-tab="ai">AI 연결하기</button></p>'
      : '<div class="ahb-sum"><div><b>' + ((u.today || {}).req || 0) + '번</b><span>오늘 부탁한 횟수</span></div><div><b>' + (sum ? man(sum) : '0') + '</b><span>한 경기에 쓰는 토큰</span></div><div><b>' + esc(pay[0]) + '</b><span>' + esc(pay[1]) + '</span></div></div>'
        + (wait ? '<p class="ahb-n">지금 작성 범위가 <b>' + LV[L.lv] + '</b>라서 ' + (L.lv === 'off' ? '저절로 쓰는 글이 없어요.' : '신문 한 면만 저절로 써요.') + ' <button type="button" class="ghost" data-as-tab="usage">범위 바꾸기</button></p>' : '');
    return '<div class="ahb">' + head
      + '<h4>저절로<small>한 번에 쓰는 토큰</small></h4>'
      + AUTO.map(f => '<div class="ahb-r"><b>' + f[1] + '</b><span>' + f[2] + '</span><i>' + (f[0] === 'paper' && L.lv === 'lite' ? '약 3천' : man(f[3])) + '</i>'
        + (on ? '<label class="ahb-sw"><input type="checkbox" role="switch" data-as-feat="' + f[0] + '" aria-label="' + f[1] + '"' + (runs(f[0]) ? ' checked' : '') + (allowed(L.lv, f[0]) ? '' : ' disabled') + '><u></u></label>' : '<i></i>') + '</div>').join('')
      + '<div class="ahb-r"><b>지난 이야기</b><span>사흘 넘게 쉬었다 열 때 한 번</span><i>약 3천</i>' + (on ? '<label class="ahb-sw"><input type="checkbox" role="switch" data-ahb-back aria-label="지난 이야기"' + (L.lv !== 'off' && Y.popOn('back') ? ' checked' : '') + (L.lv === 'off' ? ' disabled' : '') + '><u></u></label>' : '<i></i>') + '</div>'
      + '<h4>내가 누를 때만</h4>'
      + ASK.map(a => '<div class="ahb-r ahb-two"><b>' + a[1] + '</b><span>' + a[2] + '</span>' + (on && d ? '<button type="button" class="ghost" data-ahb="' + a[0] + '" aria-label="' + a[1] + ' 열기">열기</button>' : '<i></i>') + '</div>').join('')
      + '<p class="as-foot">신문 한 호가 약 6천 토큰이에요. 누를 때만 쓰는 일은 보통 한 번에 2천에서 6천 토큰이에요. 스위치는 모든 커리어에 같이 적용돼요.</p></div>';
  }
  document.addEventListener('change', e => { if (e.target.hasAttribute && e.target.hasAttribute('data-ahb-back')) try { localStorage.setItem('yagobi.pop.back', e.target.checked ? 'on' : 'off'); } catch (x) { } });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ahb]'); if (!b) return;
    const to = b.getAttribute('data-ahb'), ov = document.querySelector('.as-ov');
    if (ov) { if (ov._ygCloseAi) ov._ygCloseAi(); else ov.remove(); }
    if (to === 'chat') window.__coachChat(); else Y.navGo(to);
  });
  Y.mods.aihub = { html };
})();
