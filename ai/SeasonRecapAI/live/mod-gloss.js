/* Yagobi — 📖 숫자 설명 풍선 (mod-gloss.js), next major. Loaded by mod-qol 6 s after start, never in the mini window.
   Short labels (table heads, KPI titles, card titles) that have an explanation get a dotted underline; resting the
   mouse on one for 0.4 s shows a small bubble (뜻 · 계산 · 좋은 값). Settings: 항상 / 처음 3번만 / 끄기.
   The same words are searchable in Ctrl+K ("뜻 xG"). Scans only the screen that is open, once per screen change,
   and does nothing while our match is live. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.gloss) return;
  var MODE_K = 'yagobi.gloss.mode', SEEN_K = 'yagobi.gloss.seen';
  // [label regex, 이름, 뜻, 계산·좋은 값]
  var T = [
    [/^(경기당 )?xG$|^기대 ?득점$/, 'xG (기대 득점)', '슈팅마다 "골이 될 확률"을 더한 값. 운을 빼고 본 공격력이에요.', '1.5 이상이면 공격이 잘 풀리는 편. 상대 xG(허용)는 낮을수록 좋아요.'],
    [/^(골\s?[−-]\s?xG|xG\s?차이|결정력)$/, '골 − xG', '실제 골에서 xG를 뺀 값. +면 기대보다 많이 넣은 것(결정력·운).', '한 시즌 내내 큰 +는 오래 안 가요. 0 근처로 돌아오는 게 보통.'],
    [/^(xGA|허용 xG|xG 허용)$/, 'xG 허용', '상대 슈팅의 xG 합. 수비가 내준 찬스의 질이에요.', '낮을수록 좋음. 1.0 아래면 단단한 수비.'],
    [/^기대 순위$|^예상 순위$/, '기대 순위', '남은 경기를 수천 번 굴려 본 순위의 가운데 값.', '지금 순위보다 높으면 앞으로 오를 힘이 있다는 뜻.'],
    [/^예상 승점$/, '예상 승점', '지금 승점 + 남은 경기 승·무·패 확률로 계산한 시즌 끝 승점.', '리그 시뮬레이션과 같은 계산이에요.'],
    [/^(확률|우승 확률|승격 확률|강등 확률|PO 확률)$/, '확률', '남은 일정을 여러 번 굴려서 그 결과가 나온 비율.', '경기마다 다시 계산돼요. 5% 아래는 거의 끝, 95% 위는 거의 확정.'],
    [/^(폼|최근 폼|최근)$/, '폼', '최근 5경기 결과(승 W · 무 D · 패 L).', '왼쪽이 가장 오래된 경기.'],
    [/^(평점|평균 평점)$/, '평점', 'FM 경기 평점의 평균(10점 만점).', '7.0 이상 좋음 · 6.5 보통 · 6.2 아래 부진. 색: 초록 > 노랑 > 빨강.'],
    [/^(컨디션|체력)$/, '컨디션', '경기 뛸 수 있는 몸 상태(%).', '90 이상 충분 · 75 아래면 부상 위험이 커져요. 점검표 기준은 설정에서 바꿔요.'],
    [/^(경기 감각|감각)$/, '경기 감각', '최근 실전을 얼마나 뛰었는지(%).', '70 아래면 실수 많아짐. 리저브·친선 출전으로 올려요.'],
    [/^(사기|기분)$/, '사기', '선수 기분. 출전 시간·결과·약속이 영향을 줘요.', '좋음 이상이면 경기력 +, 나쁨이면 불만으로 이어질 수 있어요.'],
    [/^(주급 효율|가성비)$/, '주급 효율', '주급 대비 출전·평점을 본 점수.', '높을수록 돈 값을 하는 선수. 낮은 고액 주급자는 정리 후보.'],
    [/^(득실|골득실)$/, '득실', '넣은 골 − 내준 골.', '승점이 같으면 대부분 리그에서 순위를 가르는 첫 기준.'],
    [/^(능력|현재 능력|CA)$/, '능력', 'FM에 보이는 별점·능력 평가. 숨은 수치는 안 읽어요.', '같은 포지션끼리 비교할 때만 의미가 있어요.'],
    [/^(잠재력|PA)$/, '잠재력', '스카우트가 본 성장 한계 추정.', '어릴수록 오차가 커요.'],
    [/^(등급|유스 등급)$/, '등급', '야고비가 매긴 유망주 등급(S~D).', '나이·능력·성장 속도를 같이 봐요.'],
    [/^(평균 성장|성장)$/, '성장', '최근 기간 능력 변화의 평균.', '+면 크는 중. 0 근처가 길면 출전·훈련을 바꿔 보세요.'],
    [/^(몸값|가치)$/, '몸값', 'FM이 보여주는 추정 이적료.', '실제 협상가는 계약 기간·나이에 따라 달라요.'],
    [/^(순지출|순이적)$/, '순지출', '영입에 쓴 돈 − 판매로 번 돈.', '−면 번 돈이 더 많음.'],
    [/^(이적 수지|이적수지)$/, '이적 수지', '판매로 번 돈 − 영입에 쓴 돈. 결산 · 이적 목록 · 장부가 같은 계산을 써요.', '+면 번 돈이 더 많음, −면 쓴 돈이 더 많음.'],
    [/^(클린시트|무실점)$/, '클린시트', '실점 없이 끝낸 경기 수.', ''],
    [/^(승률)$/, '승률', '이긴 경기 ÷ 전체 경기.', '50% 넘으면 상위권 페이스.'],
    [/^(점유율)$/, '점유율', '공을 가진 시간 비율.', '높다고 꼭 이기는 건 아니에요. xG와 같이 보세요.'],
    [/^(빅찬스|큰 찬스)$/, '빅찬스', '골이 될 확률이 높은 찬스(대략 xG 0.35 이상).', ''],
    // welcome-v1 (jacob 12-05 "아무것도 모르는 사람 기준"): short words that showed on screens with no explanation
    [/^(xA|기대 도움)$/, 'xA (기대 도움)', '내 패스가 슈팅으로 이어졌을 때 그 슈팅의 xG. 찬스를 얼마나 잘 만들었는지예요.', '0.2 이상이면 경기마다 좋은 찬스를 만드는 편.'],
    [/^(npxG|PK 뺀 xG)$/, 'npxG', '페널티킥을 뺀 xG. 필드 플레이만의 공격력이에요.', 'PK를 많이 찬 선수를 공정하게 비교할 때 써요.'],
    [/^(공격P|공격 포인트)$/, '공격 포인트', '골 + 도움을 합친 수.', '점선 표시는 xG + xA(기대값)예요.'],
    [/^(MOM|팬 MOM|POTM)$/, 'MOM', '경기 최우수 선수. 팬 MOM은 야고비 팬 투표 1위예요.', ''],
    [/^(PK|페널티)$/, 'PK', '페널티킥.', ''],
    [/^(OVR|카드 OVR)$/, 'OVR', '선수 카드의 종합 점수(야고비 카드 기준). FM의 숨은 능력치가 아니에요.', '시즌 기록이 좋으면 올라가요.'],
    [/^(H2H|상대 전적)$/, '상대 전적', '이 상대와 지금까지 붙은 결과(승 · 무 · 패).', ''],
    [/^(XP|감독 레벨)$/, '감독 레벨', '야고비를 쓰며 경기 · 업적으로 쌓는 경험치 단계. 게임 결과에는 영향이 없어요.', ''],
    [/^(PPDA|압박)$/, '압박 (PPDA)', '상대 패스 몇 번마다 우리가 수비 행동을 했는지.', '낮을수록 강한 압박.'],
    [/^(카드 레벨|레벨)$/, '카드 레벨', '선수 카드 등급. 시즌 기록이 쌓이면 올라가요.', ''],
    [/^(Y코인|코인)$/, 'Y코인', '야고비 안에서만 쓰는 포인트. 실제 돈이 아니에요.', '업적·공약·예측으로 모아 상점에서 써요.']
  ];
  var G = { d: null, view: '', t: 0, tip: null, timer: 0, css: false, find: false };
  function mode() { try { return localStorage.getItem(MODE_K) || 'all'; } catch (e) { return 'all'; } }
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_K) || '{}') || {}; } catch (e) { return {}; } }
  function live() { try { return Y.matchOn ? Y.matchOn() : false; } catch (e) { return false; } }
  function termOf(txt) {
    txt = String(txt || '').replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 16) return -1;
    for (var i = 0; i < T.length; i++) if (T[i][0].test(txt)) return i;
    return -1;
  }
  function css() {
    if (G.css) return; G.css = true;
    var c = document.createElement('style'); c.id = 'yg-gloss-css';
    c.textContent = '.yg-gl{text-decoration:underline dotted rgba(var(--acc-rgb),.7);text-underline-offset:3px;cursor:help}'
      + '.yg-tip{position:fixed;z-index:9200;width:280px;background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.5);padding:9px 11px;font-size:12.5px;line-height:1.5;color:var(--ink);pointer-events:none}'
      + '.yg-tip b{display:block;font-size:13px;margin-bottom:3px;color:var(--acc)}.yg-tip small{display:block;color:var(--muted);margin-top:4px;font-size:11.5px}.yg-tip em{display:block;font-style:normal;color:var(--faint);font-size:10.5px;margin-top:5px}';
    document.head.appendChild(c);
  }
  function scan() {
    G.t = 0;
    if (mode() === 'off' || live()) return;
    var v = document.querySelector('.view.on'); if (!v) return;
    css();
    var sn = mode() === 'first' ? seen() : null;
    var els = v.querySelectorAll('th, .kpi>span, .kp-l, .card h3, .card h4, .yq-ph, .lbl');
    for (var i = 0; i < els.length && i < 400; i++) {
      var e = els[i]; if (e.dataset.yg) continue;
      var n = termOf(e.textContent); e.dataset.yg = n < 0 ? '-' : String(n);
      if (n >= 0 && (!sn || (sn[n] || 0) < 3)) e.classList.add('yg-gl');
    }
  }
  function later() { if (!G.t) G.t = setTimeout(scan, 450); }
  function hide() { clearTimeout(G.timer); G.timer = 0; if (G.tip) { G.tip.remove(); G.tip = null; } }
  function show(el) {
    var n = +el.dataset.yg; if (!(n >= 0) || !T[n]) return;
    hide();
    var r = el.getBoundingClientRect(), t = document.createElement('div'); t.className = 'yg-tip';
    t.innerHTML = '<b>' + Y.esc(T[n][1]) + '</b>' + Y.esc(T[n][2]) + (T[n][3] ? '<small>' + Y.esc(T[n][3]) + '</small>' : '') + '<em>점선 밑줄 = 설명 있음 · 설정에서 끄기</em>';
    document.body.appendChild(t); G.tip = t;
    var x = Math.min(Math.max(8, r.left), innerWidth - 290), y = r.bottom + 6;
    if (y + t.offsetHeight > innerHeight - 8) y = Math.max(8, r.top - t.offsetHeight - 6);
    t.style.left = x + 'px'; t.style.top = y + 'px';
    if (mode() === 'first') { var s = seen(); s[n] = (s[n] || 0) + 1; try { localStorage.setItem(SEEN_K, JSON.stringify(s)); } catch (e) { } if (s[n] >= 3) el.classList.remove('yg-gl'); }
  }
  function bind() {
    document.addEventListener('mouseover', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('.yg-gl') : null;
      if (!el) { if (G.timer || G.tip) hide(); return; }
      if (G.tip && G.tip._el === el) return;
      clearTimeout(G.timer); G.timer = setTimeout(function () { show(el); if (G.tip) G.tip._el = el; }, 400);
    }, { passive: true });
    document.addEventListener('scroll', hide, { passive: true, capture: true });
    window.addEventListener('yagobi:view', function () { hide(); later(); });
  }
  function findReg() {
    if (G.find || !Y.find) return; G.find = true;
    Y.find.add(function () {
      var out = T.map(function (x) { return { g: '용어 뜻', icon: '📖', t: x[1], s: x[2], k: '뜻 용어 설명 ' + x[1], go: function () { Y.toast('📖', x[1], x[2] + (x[3] ? ' ' + x[3] : ''), false); } }; });
      var m = mode(), lab = { all: '항상', first: '처음 3번만', off: '끄기' };
      out.push({ g: '설정', icon: '📖', t: '숫자 설명 풍선: ' + lab[m], s: '누르면 항상 → 처음 3번만 → 끄기 순서로 바뀌어요', k: '설명 풍선 툴팁 뜻 끄기', go: function () { setMode(m === 'all' ? 'first' : m === 'first' ? 'off' : 'all'); } });
      return out;
    });
  }
  function setMode(m) {
    try { localStorage.setItem(MODE_K, m); } catch (e) { }
    var els = document.querySelectorAll('[data-yg]'); for (var i = 0; i < els.length; i++) { els[i].classList.remove('yg-gl'); delete els[i].dataset.yg; }
    hide(); later();
    Y.toast('📖', '숫자 설명 풍선', m === 'all' ? '항상 보여요' : m === 'first' ? '용어마다 처음 3번만 보여요' : '껐어요 (Ctrl+K "풍선"으로 다시 켜기)', false);
  }
  function tick(d) {
    G.d = d;
    if (!G.bound) { G.bound = true; bind(); }
    findReg();
    if (live()) return;
    var v = Y.state && Y.state.view;
    if (v !== G.view) { G.view = v; later(); }
    else later();   // the open screen may have re-rendered; scan skips labels it already looked at
  }
  Y.gloss = { mode: mode, setMode: setMode, terms: function () { return T.map(function (x) { return x[1]; }); } };
  Y.mods.gloss = { tick: tick };
})();
