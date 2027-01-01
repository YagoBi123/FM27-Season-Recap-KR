(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.find) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RECENT = 'yagobi.find.recent', providers = [], ov = null, sel = 0, hits = [];

  // ── text matching ────────────────────────────────────────
  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function cho(s) { var o = ''; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 0xAC00; o += c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : s[i]; } return o; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/[\s·・\-_.'’]+/g, ''); }
  function isCho(q) { return /^[ㄱ-ㅎ]+$/.test(q); }
  // higher is better; 0 = no match
  function score(q, it) {
    var t = it._n || (it._n = norm(it.t)), k = it._k || (it._k = norm(it.k || '')), all = t + ' ' + k;
    if (!q) return 1;
    if (isCho(q)) { var c = it._c || (it._c = cho(t + (it.k ? ' ' + norm(it.k) : ''))); var ci = c.indexOf(q); return ci < 0 ? 0 : (ci === 0 ? 60 : 40) + (it.set ? 20 : 0); }
    if (t === q || (it._k0 || (it._k0 = norm(String(it.k || '').split(' ')[0]))) === q) return 100;
    // find-words-v1: 'xG (기대 득점)' is an exact hit for 'xg', above 'xG 허용'
    if ((it._tp != null ? it._tp : (it._tp = norm(String(it.t || '').split(/\s*[(（]/)[0]))) === q) return 98;
    if (it.w && q.length >= 2) { var W = it._w || (it._w = it.w.split('|').map(norm)); var wi = W.indexOf(q); if (wi >= 0) return 97 - Math.min(4, wi); if (W.some(function (x) { return x.indexOf(q) === 0; })) return 82; }
    if (it.set && q.length >= 3 && t.indexOf(q) >= 0) return t.indexOf(q) === 0 ? 97 : 96;   // set-find-v1: a settings row whose own name holds the words beats a shop item of the same name
    if (t.indexOf(q) === 0) return 90 - Math.min(20, t.length - q.length);
    var i = all.indexOf(q); if (i >= 0) return 70 - Math.min(30, i);
    // letters in order (perkins → "prk")
    var j = 0; for (var n = 0; n < t.length && j < q.length; n++) if (t[n] === q[j]) j++;
    return j === q.length && q.length >= 3 ? 20 : 0;
  }

  // find-say-v1 (FM코리아 12-18: told to set '읽는 양', could not find it): the words people really use for a setting. Ctrl+K and the
  // settings window's own search both read this list, so they answer the same.
  var WORDS = {
    "채팅창 크기": "창 크기|채팅 크기|팬 채팅 크기|오버레이 크기|크기 조절|창 작게|창 크게|해상도|배율|크기",
    "채팅창 자리": "창 위치|채팅 위치|위치|자리|창 옮기기|채팅 옮기기|창 이동|오버레이 위치|해상도",
    "크기와 자리 처음대로": "창 크기|창 위치|위치 초기화|크기 초기화|크기 되돌리기|창이 안 보여요|창 안 보임|해상도",
    "팬 채팅": "채팅 끄기|채팅 켜기|팬 채팅 끄기|팬 채팅 켜기|채팅 숨기기",
    "글자 크기": "화면 크기|화면 배율|창 크기|크기",
    "비서 자막": "비서 끄기|비서 켜기|비서 숨기기|자막 끄기|비서 위치|비서 크기|자막 크기",
    "비서 설정": "비서 끄기|비서 이름|비서 말투|비서 사진|월간 보고|월간 보고 끄기|지난달|지난달 다시 보기",
    "정보판 (가운데 위)": "정보판 크기|정보판 위치|정보판 끄기|정보판 켜기|창 크기|창 위치",
    "경기 기록 (오른쪽 위)": "경기 기록 크기|경기 기록 위치|경기 기록 끄기",
    "선수 기록 판": "선수 기록 크기|선수 기록 위치|선수 기록 끄기|평점 끄기",
    "득점자 카드": "득점 카드|골 카드|득점 카드 끄기|득점 카드 크기|골 카드 끄기",
    "골 연출 (GOAL!)": "골 연출 끄기|골 화면 끄기|goal 끄기",
    "오버레이 버튼 (FM 위)": "오버레이 끄기|오버레이 켜기|전부 끄기|다 끄기",
    "야고비가 경기 중 읽는 양": "읽는 양|경기 기록 갱신 빈도|갱신 빈도|가볍게|느려요|렉|끊김"
  };

  // ── what can be found ────────────────────────────────────
  var SETS = [['look', '🎨', '화면 · 밝기 · 테마 · 글자 크기'], ['match', '⚽', '경기 중 화면'], ['fm', '🔗', 'FM과 함께'], ['cont', '▶️', '진행'], ['player', '👤', '선수 정보'], ['noti', '🔔', '팝업 · 알림'], ['tools', '🤖', 'AI · 단축키'], ['lab', '🧪', '실험 기능'], ['about', 'ℹ️', '정보 · 도구 · 백업']];
  var ALIAS = { office: '진행 FM 조작 할 일 수신함 회의 로테이션 운영 방침 휴대폰', now: '홈 현황 대시보드 첫 화면', game: '라이브 중계 경기중', matches: '지난 경기 기록 리포트 결과', predict: '예측 전망 순위 예상', squad: '선수단 선수 목록', desk: '영입 데스크', 'desk@check': '부상 부상자 메디컬 컨디션', 'desk@alert': '계약 재계약 계약 만료', 'desk@value': '계약 주급', training: '훈련 트레이닝', youth: '유스 유소년 아카데미 유망주 인테이크', scout: '스카우트 스카우팅 쇼트리스트 영입 후보', market: '이적 이적시장 이적료 영입 방출', story: '뉴스 신문 칼럼 뉴스룸', fans: '팬 팬광장 서포터', diary: '다이어리 일기 감독 일지', stats: '기록 스탯 선수 기록', trophy: '트로피 트로피룸 우승 박물관 레전드', recap: '시즌 결산 리캡 요약', ach: '업적 도전 미션', cards: '카드 앨범 도감', deck: '덱 시즌 덱', shop: '상점 꾸미기 Y코인 스킨 코인' };
  var OLD = { insights: '요즘 왜 이러지 부진 연패 기대 득점', 'trophy@eleven': '포지션 계보 주전 역사 베스트 11', matches: '일정 리포트 달력', analysis: '경기 보관함', 'squad@list': '스쿼드', 'desk@check': '스쿼드 플랜 진단 메디컬', 'desk@alert': '계약 센터 만료 주급 방출 팔 선수 주급 관리', scout: '유망주 50 이적 일기 영입 센터 영입 진행 일지 내 명단', story: '가판대 지난 호 스크랩북', stats: '선수 기록 우리 팀 선수', leaders: '리그 TOP 리그 순위 득점왕 득점 순위 도움왕 어시스트 순위', records: '팀 기록 징크스 골 지도', trend: '시즌 평균 최근 5경기', market: '시장 현황 예산', nsp: '여름 계획 다음 시즌 준비', 'desk@ledger': '라이벌 이적시장 대결 팀 주가지수 이적 성적표', lobby: '기록 로비 구단 연감', '@report': '결산 리포트 결산 책 시즌 리캡 공유 공유하기 이미지', 'trophy@year': '커리어 연감 시즌 비교', 'trophy@room': '명예의 전당', 'trophy@league': '우리 리그의 역사 역대 우승팀 득점왕 지난 순위표', 'trophy@wiki': '클럽 위키 백과', 'trophy@legend': '명예의 전당 떠난 선수 근황 통산 순위 통산 비교', mcard: '감독 카드 감독 연대기 커리어 북 내 모든 커리어 감독 인생', 'club@shirts': '등번호', club: '미디어 기자회견', fans: '미디어', ach: '목표 공약 업적 벽' };
  function screens() {
    var out = [], seen = {};
    if (Y.mods.rooms && Y.mods.rooms.on()) {   // rooms-map-v1: the same names and places as the menu; OLD = what a screen was called before
      Y.mods.rooms.ROOMS.forEach(function (r) {
        r.tabs.forEach(function (tab) {
          (tab[3] || [tab]).forEach(function (m) {
            var key = m[0], base = key.split('@')[0]; if (seen[key]) return; seen[key] = 1;
            var own = m[1] === '한눈에' ? r.n + ' 한눈에' : m[1];
            out.push({ g: '화면', icon: '▦', t: own, s: r.n + (tab[3] ? ' › ' + tab[1] : ''), k: key + ' ' + (OLD[key] || '') + ' ' + (ALIAS[key] || ALIAS[base] || ''), go: function () { Y.navGo(key); } });
          });
        });
      });
      return out;
    }
    [].forEach.call(document.querySelectorAll('#subs .sub[data-view]'), function (b) {
      var v = b.getAttribute('data-view'), sp = b.querySelector('span'), ic = b.querySelector('i'), kb = b.querySelector('kbd'), grp = '';
      for (var e = b.previousElementSibling; e; e = e.previousElementSibling) if (e.classList.contains('sub-group')) { grp = e.textContent.trim(); break; }
      if (seen[v]) return; seen[v] = 1;
      out.push({ g: '화면', icon: ic ? ic.textContent : '📄', t: sp ? sp.textContent.trim() : v, s: grp, k: v + ' ' + (ALIAS[v] || ''), kbd: kb ? kb.textContent.trim() : '', go: function () { if (v === 'shop' && Y.shop) Y.shop.open(''); else Y.navGo(v); } });
    });
    var H = Y.hubs || {};
    Object.keys(H).forEach(function (h) { (H[h] || []).forEach(function (x) { if (seen[x[0]]) return; seen[x[0]] = 1; var m = String(x[1]).match(/^(\S+)\s+(.*)$/); out.push({ g: '화면', icon: m ? m[1] : '📄', t: m ? m[2] : x[1], s: '탭', k: x[0], go: function () { Y.navGo(x[0]); } }); }); });
    return out;
  }
  function people(d) {
    var out = [], seen = {};
    (d.squad || []).forEach(function (p) {
      if (!p || !p.name) return;
      var key = p.id != null ? 'id:' + p.id : p.name;
      if (seen[key]) return; seen[key] = seen[p.name] = 1;
      var bits = [p.pos, p.age ? p.age + '세' : '', p.injured ? '부상' : '', p.goals ? p.goals + '골' : '', p.rating ? '평점 ' + Number(p.rating).toFixed(2) : ''].filter(Boolean);
      out.push({ g: '우리 선수', icon: '👤', face: p, t: p.name, s: bits.join(' · '), k: (p.pos || '') + ' ' + (p.number || ''), go: function () { openSquad(p.name, p.id); } });
    });
    try {
      var M = Y.scModel && (d.scouting || d.scouted || d.scoutSearch) ? Y.scModel(d) : null;
      (M && M.all || []).forEach(function (pl) {
        if (!pl || !pl.name || seen[pl.name] || pl.mine) return; seen[pl.name] = 1;
        out.push({ g: '스카우트 · 영입 후보', icon: '🔭', face: { id: pl.raw && pl.raw.id, name: pl.name, logo: pl.clubId }, t: pl.name, s: [pl.raw && pl.raw.pos, pl.age ? pl.age + '세' : '', pl.club].filter(Boolean).join(' · '), k: (pl.club || '') + ' ' + (pl.raw && pl.raw.pos || ''), go: function () { Y.navGo('scout'); setTimeout(function () { try { Y.scOpen(pl.key); } catch (e) { } }, 60); } });
      });
    } catch (e) { }
    ((d.youth || {}).players || []).forEach(function (p) {
      if (!p || !p.name || seen[p.name]) return; seen[p.name] = 1;
      out.push({ g: '유스', icon: '🌱', face: p, t: p.name, s: [p.pos || p.group, p.age ? p.age + '세' : '', p.team || ''].filter(Boolean).join(' · '), k: (p.pos || p.group || '') + ' 유스', go: function () { Y.navGo('youth'); } });
    });
    return out;
  }
  var SETROOM = { look: '자주 바꾸는 것', match: '오버레이', infmset: 'FM 안 세부 설정', noti: '경기 뒤 알림', fm: '경기 화면 · FM 연결', feat: '기능', about: '도움', lab: '실험' };
  var SETSEED = [["밝기","look","화면 테마 다크모드 라이트 밝게 어둡게 색 테마 다크 모드 라이트 모드"],["글자 크기","look","자동 90% 100% 110% 120% 130% 글씨 폰트 크기 확대 축소 줌 zoom 글씨 크기 폰트 크기"],["화면 모양","look","야고비 야고비 Lite FM 느낌"],["메뉴 자리","look","위쪽 왼쪽 상단 사이드바 방 메뉴 옮기기 원래대로"],["구단 색 포인트","look","팀 컬러 색상"],["배경 그림","look","배경화면 이미지"],["🎨 테마","look","테마 화면 스킨 꾸미기 skin 먹빛 분석실 색"],["🔊 소리","look","켜기 알림음만 끄기 다 끄기 음소거 볼륨 소리 끄기 효과음 mute"],["알림음","look","켜기 끄기 효과음 띵동"],["골 · 스킨 소리","look","켜기 끄기"],["글꼴","look","폰트 font 글씨체"],["색약용 색","look","색맹 접근성"],["움직임 줄이기","look"],["팬 채팅","match","오버레이 팬채팅 채팅창 응원 후원 구독"],["채팅창 크기","match","오버레이 작게 보통 크게"],["채팅창 자리","match","오버레이 오른쪽 아래 오른쪽 위 왼쪽 위 직접"],["크기와 자리 처음대로","match","되돌리기"],["채팅창 모양","match","오버레이 작게 기본"],["채팅창 보이는 때","match","하이라이트 경기 중 계속 3D"],["채팅창 진하기","match","유리처럼 투명도"],["경기 기록 (오른쪽 위)","infmset","경기기록 xG 점유율 슈팅 유효 슛"],["정보판 (가운데 위)","infmset","정보창 순위 흐름 다른 경기 이야기 골 순간 띠 큰 순간만 보기"],["비서 자막","infmset","비서자막 자리 정보판 아래 채팅 안 따로 긴급 강조"],["선수 기록 판","infmset","평점 체력 포지션"],["골 연출 (GOAL!)","infmset","골 득점 띠"],["득점자 카드","infmset","골 넣은 선수"],["교체 카드","infmset"],["승부차기","infmset"],["경기 카드","infmset","킥오프"],["짧은 알림","infmset"],["결산 최근 경기","infmset"],["오버레이 버튼 (FM 위)","match","FM 위 켜고 끄기 버튼 오버레이 체크리스트 전부 끄기 한 번에 다 끄기 다시 켜기 켜고 끄기 버튼 눈 숨기기"],["📺 다른 방송 플러그인과 같이 쓰기","match","자동 켜기 끄기 obs 스트리머 방송인"],["다른 창을 띄웠을 때","match","게임 볼 때만 항상 맨 위 항상 위 맨 위 숨기기"],["비서 설정","match","비서 사진 말투"],["🔔 팝업 양","noti","다 보기 알맞게 조용히 팝업 끄기 알림 줄이기"],["경기 뒤 소식","noti","한눈 요약 같은 크기로 하나씩 하나씩 예전"],["카드 팩 순서","noti","결과 먼저 팩 먼저"],["작은 알림 사라지는 시간","noti","안 닫음 5초 10초 30초 토스트 알림 시간"],["경기 뒤 팝업 속도","noti","빠른 보통 몰입 템포 흐름"],["큰 소식 보여 주는 방법","noti","팝업으로 한 줄만"],["경기 결과 팝업","noti"],["업적 팝업","noti"],["카드 팩 팝업","noti"],["팩 개봉 연출","noti","전광판 애니메이션"],["이적시장 결산 팝업","noti"],["이적 포스터","noti"],["시즌 리와인드 팝업","noti"],["시즌 결산 팝업","noti"],["트로피 팝업","noti"],["챌린지 완료 팝업","noti"],["패치 노트 팝업","noti"],["빅매치 특집 팝업","noti"],["매치데이 프로그램","noti"],["데이터 카드 팝업","noti"],["신문 · 칼럼 도착 알림","noti"],["작은 알림 전체","noti"],["이적 소식 알림","noti"],["카드 알림","noti"],["기자회견 알림","noti"],["팬 투표 알림","noti"],["경기 시작하면 경기 화면 열기","fm","자동 전환 킥오프 라이브"],["경기 화면 맨 위에 점수 고정","fm","전광판 스코어보드"],["골 2D 다시 보기","fm","리플레이 다시보기 replay"],["FM 켜면 야고비도 켜기","fm","자동 실행 시작 같이 켜기 자동 시작 시작프로그램"],["FM 끄면 야고비도 끄기","fm","자동 종료 같이 끄기"],["야고비 창을 맨 위에 고정","fm","항상 위 핀 pin topmost"],["FM 안 시즌 결산 창","fm","ctrl+f6 결산 게임 안"],["FM이 기다릴 때 알려주기","fm"],["야고비가 경기 중 읽는 양","fm","가벼움 보통 풍부 성능 fps 프레임 렉 끊김 버벅 느려 프레임 드랍 최적화 사양"],["경기 중 실시간 읽기","fm","live 프레임 fps 렉 끊김 버벅 프레임 드랍"],["실시간 평점 · 선수 기록","fm","렉 끊김 가볍게"],["실시간 순위표 · 다른 경기","fm"],["시즌 성장 ▲▼ 보이기","feat","스쿼드"],["전술 연구실","feat","전술 tactic"],["AI 고르기","feat","gpt chatgpt claude gemini 인공지능 ai 연결"],["Y코인 · 산 물건 모든 세이브에서 쓰기","feat","코인 상점 공유"],["🔍 CA/PA 보기","feat","다 끄기 CA만 CAPA 다 스쿼드 숨은 능력치 현재능력 잠재능력 ca pa"],["AI로 전술 대화","feat"],["비서의 팀 지침 추천","feat"],["선수별 역할 추천","feat"],["개인 지침 추천","feat"],["역할 이름을 FM 줄임말로","feat"],["자리별 약점 지도","feat"],["호흡 짝꿍","feat"],["교체 플랜","feat"],["전술 A/B 비교","feat"],["움직임 화살표 · 재생","feat"],["열 때 움직임 자동 재생","feat"],["다음 상대 맞춤 카드","feat"],["비서 체크","feat"],["FM 메타 보이기","feat"],["스카우팅 풀 후보","feat"],["아카데미 · 유스 후보","feat","아카데미 후보 유스 성장 경로 아카데미 후보 · 유스 성장 경로"],["비서 추천(영입)으로 이어 찾기","feat"],["자리 적합도 계산","feat","50 : 50 60 : 40 기본 70 : 30"],["야고비 깔기 전 기록 불러오기","feat"],["같은 커리어의 다른 세이브 알려 주기","feat","대시보드"],["🔗 예전 세이브 이어 보기","feat"],["도움말 · 자주 묻는 질문","about","faq 도움 사용법"],["오류 신고","about","버그 신고 에러 bug"],["패치 노트","about","업데이트 변경 내역 버전"],["처음 안내 다시 보기","about","대시보드 홈 초기화 리셋 처음대로"],["기록 백업 · 다른 PC로","about","백업 복원 이사 옮기기"],["저장 공간","about","저장공간 용량 부족 기록 창고 IndexedDB 사용량 storage 가득"],["얼굴 팩 폴더","about","페이스팩 face 얼굴"],["단축키 바꾸기","about","키 hotkey 핫키"],["문제 진단","about","안됨 오류 점검"],["야고비 삭제","about","제거 언인스톨 uninstall 지우기"],["비서 추천 조건을 FM 선수 검색에 넣기","lab"],["야고비에서 FM 날짜 진행","lab"],["🧮 Yagobi Stat · FM 경기 평점 공식","lab","FM 원본 짠물 기본 후함"]];
  var setMemo = { raw: null, rows: SETSEED };
  function setRows() {
    var raw = null; try { raw = localStorage.getItem('yagobi.setidx'); } catch (e) { }
    if (raw === setMemo.raw) return setMemo.rows;
    var c = null; try { c = JSON.parse(raw || 'null'); } catch (e) { }
    var rows = SETSEED;
    if (c && c.ver === 2 && Array.isArray(c.rows)) {
      var got = {}, hid = {}; (c.hid || []).forEach(function (h) { hid[h] = 1; }); c.rows.forEach(function (x) { got[x[0] + '|' + x[1]] = x; });
      rows = SETSEED.filter(function (x) { return !hid[x[0] + '|' + x[1]]; }).map(function (x) { var g = got[x[0] + '|' + x[1]]; if (g) delete got[x[0] + '|' + x[1]]; return g ? [x[0], x[1], (x[2] || '') + ' ' + g[2]] : x; });
      Object.keys(got).forEach(function (k) { rows.push(got[k]); });
    }
    setMemo = { raw: raw, rows: rows }; return rows;
  }
  // find-now-v1: these change right in the result row, without opening the settings window
  function K() { return Y.ovck || null; }
  var CTL = {
    '채팅창 크기': { o: [['s', '작게'], ['m', '보통'], ['l', '크게']], get: function () { return K() && K().cur('sz.chat'); }, set: function (v) { K().opt('sz.chat', v); } },
    '팬 채팅': { o: [['1', '켜기'], ['0', '끄기']], get: function () { return K() && (K().is('on') ? '1' : '0'); }, set: function (v) { K().set('on', v === '1'); } },
    '글자 크기': { o: [['90', '90%'], ['100', '100%'], ['110', '110%'], ['120', '120%']], get: function () { return Y.zoomPick ? Y.zoomPick() : ''; }, set: function (v) { Y.zoomPick(v); } },
    '크기와 자리 처음대로': { o: [['1', '되돌리기']], get: function () { return K() && 'x'; }, set: function () { K().reset(); return 1; } }
  };
  function settings() {
    var seen = {};
    var rows = setRows().map(function (x) {
      var m = String(x[0]).match(/^([^\s\w가-힣ㄱ-ㅎ]+)\s+(.+)$/), t = m ? m[2] : x[0], key = t + '|' + x[1]; if (seen[key]) return null; seen[key] = 1;
      return { g: '설정', icon: m ? m[1] : '⚙', t: t, s: '⚙ 설정 › ' + (SETROOM[x[1]] || '설정'), k: (x[2] || '') + ' 설정', set: 1, w: WORDS[t] || '', ctl: CTL[t], go: function () { Y.openSettings(x[1], t); } };
    }).filter(Boolean);
    // find-2d-v1 (PC 12-05: '2D 피치' found only shop skins): the 2D pitch switch itself, above the skins
    return rows.concat(SETS.map(function (s) { return { g: '설정', icon: s[1], t: s[2], s: '⚙ 설정', k: '설정 ' + s[0], go: function () { Y.openSettings(s[0]); } }; }))
      .concat([{ g: '바로 하기', icon: '🟩', t: '2D 피치 켜기 · 끄기', s: '⚙ 설정 › 경기 중 성능', k: '2d 피치 2D 경기장 실시간 pitch 미니맵 켜기 끄기', go: function () { Y.openSettings('perf'); } }]);
  }
  function shopItems() {
    var S = Y.shop, cat = S && S.catalog ? S.catalog() : null, out = [];
    (cat || []).forEach(function (g) { (g.items || []).forEach(function (it) {
      if (!it || !it.price) return;
      out.push({ g: '상점', icon: g.icon || '🛍', t: it.name, s: g.name + (it.own ? ' · 가짐' : ''), k: g.name + ' 상점 스킨', price: it.own ? '' : it.price, go: function () { S.open(g.cat + ':' + it.id); } });
    }); });
    return out;
  }
  function openSquad(name, id) {
    if (Y.openPlayer) return Y.openPlayer({ name: name, id: id });
    var a = document.createElement('i'); a.setAttribute('data-pid', name); a.hidden = true; document.body.appendChild(a); a.click(); a.remove();
  }
  function index() {
    var d = (Y.state && Y.state.data) || {}, all = [];
    [screens, function () { return people(d); }, settings, shopItems].concat(providers).forEach(function (f) { try { all = all.concat(f(d) || []); } catch (e) { } });
    return all;
  }

  // ── the box ──────────────────────────────────────────────
  var GB = { '바로 하기': 30, '화면': 25, '우리 선수': 12, '설정': 6, '스카우트 · 영입 후보': 4, '유스': 4, '상점': -12 };
  var GROUP_ORDER = ['바로 하기', '화면', '우리 선수', '스카우트 · 영입 후보', '유스', '설정', '상점'];
  function recent() { var r = Y.loadJson ? Y.loadJson(RECENT, []) : []; return Array.isArray(r) ? r : []; }
  function remember(it) { var r = recent().filter(function (x) { return x !== it.g + '|' + it.t; }); r.unshift(it.g + '|' + it.t); if (Y.saveJson) Y.saveJson(RECENT, r.slice(0, 8)); }
  function face(it) {
    if (!it.face) return '<i class="yf-ic">' + esc(it.icon) + '</i>';
    var f = ''; try { f = Y.faceHtml ? Y.faceHtml(it.face.id, it.face.name || it.t, 'yf-face', it.face.logo) : ''; } catch (e) { }
    return f || '<i class="yf-ic">' + esc(it.icon) + '</i>';
  }
  function search(q) {
    var all = index(), nq = norm(q);
    if (!nq) {
      var rc = recent(), byKey = {}; all.forEach(function (it) { byKey[it.g + '|' + it.t] = it; });
      var first = rc.map(function (k) { return byKey[k]; }).filter(Boolean).map(function (it) { var c = Object.create(it); c.g0 = it.g; c.g = '최근'; return c; });
      var quick = all.filter(function (it) { return it.g === '바로 하기'; });
      var scr = all.filter(function (it) { return it.g === '화면'; }).slice(0, first.length ? 6 : 10);
      return first.concat(quick).concat(scr);
    }
    var res = [];
    var ws = String(q).trim().split(/\s+/).map(norm).filter(Boolean);
    all.forEach(function (it) {
      var s = score(nq, it);
      if (!s && ws.length > 1) { s = 999; for (var w = 0; w < ws.length && s; w++) s = Math.min(s, score(ws[w], it)); if (s) s -= 5; }
      if (s) res.push([s + (GB[it.g] || 0), it]);
    });
    res.sort(function (a, b) { return b[0] - a[0]; });
    // keep the groups together in a fixed order, best groups first
    var out = [], per = {};
    res.forEach(function (x) { var g = x[1].g; per[g] = per[g] || []; if (per[g].length < (g === '상점' ? 4 : 6)) per[g].push(x); });
    var order = Object.keys(per).sort(function (a, b) { return per[b][0][0] - per[a][0][0] || GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b); });
    order.forEach(function (g) { per[g].forEach(function (x) { out.push(x[1]); }); });
    return out.slice(0, 24);
  }
  function hl(t, q) {
    var nq = norm(q); if (!nq || isCho(nq)) return esc(t);
    var low = t.toLowerCase(), i = low.indexOf(q.toLowerCase().trim()); if (i < 0) return esc(t);
    var n = q.trim().length; return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + n)) + '</mark>' + esc(t.slice(i + n));
  }
  function ctl(it) { try { return it.ctl && it.ctl.get() ? it.ctl : null; } catch (e) { return null; } }
  function ctlHtml(it, i) {
    var c = ctl(it); if (!c) return '';
    var v = String(c.get()); return '<span class="yf-c" data-yfc="' + i + '" role="group" aria-label="' + esc(it.t) + '">' + c.o.map(function (o) { return '<button type="button" data-yfv="' + o[0] + '" aria-pressed="' + (o[0] === v) + '">' + o[1] + '</button>'; }).join('') + '</span>';
  }
  function draw() {
    var q = ov.querySelector('input').value, box = ov.querySelector('.yf-list');
    hits = search(q); if (sel >= hits.length) sel = Math.max(0, hits.length - 1);
    if (!hits.length) { box.innerHTML = '<div class="yes yf-empty">' + (window.YG && YG.esArt ? YG.esArt('search') : '') + '<b>“' + esc(q) + '”에 맞는 화면 · 선수 · 설정이 없어요</b><span>초성(ㄷㅅㅂㄷ)이나 성만 써도 돼요</span></div>';   /* es-v1 */ return; }
    var h = '', g0 = null;
    hits.forEach(function (it, i) {
      if (it.g !== g0) { g0 = it.g; h += '<p class="yf-g">' + esc(g0) + '</p>'; }
      h += '<div class="yf-r"><button type="button" class="yf-it' + (i === sel ? ' on' : '') + '" data-yfi="' + i + '">' + face(it) + '<span class="yf-t"><b>' + hl(it.t, q) + '</b>' + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</span>'
        + (it.price ? '<em class="yf-pr"><i class="ycn"></i>' + esc(Y.num ? Y.num(it.price) : it.price) + '</em>' : '') + (it.kbd ? '<kbd>' + esc(it.kbd) + '</kbd>' : '') + (i === sel && !ctl(it) ? '<em class="yf-go">열기 ↵</em>' : '') + '</button>' + ctlHtml(it, i) + '</div>';
    });
    box.innerHTML = h;
    var on = box.querySelector('.yf-it.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  }
  function pick(i) { var it = hits[i]; if (!it) return; close(); remember(it.g0 ? Object.assign({}, it, { g: it.g0 }) : it); try { it.go(); } catch (e) { if (Y.diag) Y.diag('find', e); } }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function open(q) {
    if (ov) { ov.querySelector('input').focus(); return; }
    css();
    ov = document.createElement('div'); ov.className = 'yf-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '어디서나 찾기');
    ov.innerHTML = '<div class="yf-box"><label class="yf-q"><span>🔎</span><input type="text" spellcheck="false" autocomplete="off" placeholder="화면 · 선수 · 설정 · 상점 아이템 찾기 (초성도 돼요)"><kbd>Ctrl</kbd><kbd>K</kbd></label><div class="yf-list"></div>'
      + '<p class="yf-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 고르기</span><span><kbd>↵</kbd> 열기</span><span><kbd>Esc</kbd> 닫기</span><span class="yf-n"></span></p></div>';
    document.body.appendChild(ov); sel = 0;
    var inp = ov.querySelector('input'); inp.value = q || ''; inp.focus();
    inp.addEventListener('input', function () { sel = 0; draw(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(hits.length - 1, sel + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); if (inp.value) { inp.value = ''; sel = 0; draw(); } else close(); }
    });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    ov.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest('[data-yfv]');
      if (c) { e.stopPropagation(); var it = hits[+c.parentNode.getAttribute('data-yfc')], done = 0; try { done = it.ctl.set(c.getAttribute('data-yfv')); } catch (er) { if (Y.diag) Y.diag('find', er); } draw(); if (done) { c = ov.querySelector('[data-yfc="' + hits.indexOf(it) + '"] [data-yfv]'); if (c) c.textContent = '되돌렸어요'; } ov.querySelector('input').focus(); return; }
      var b = e.target.closest && e.target.closest('[data-yfi]'); if (b) pick(+b.getAttribute('data-yfi')); });
    ov.addEventListener('mousemove', function (e) { var b = e.target.closest && e.target.closest('[data-yfi]'); if (b && +b.getAttribute('data-yfi') !== sel) { sel = +b.getAttribute('data-yfi'); [].forEach.call(ov.querySelectorAll('.yf-it'), function (x, i) { x.classList.toggle('on', i === sel); }); } });
    draw();
    var n = 0; try { n = index().length; } catch (e) { } ov.querySelector('.yf-n').textContent = n + '개 중에서 찾아요';
  }
  window.addEventListener('blur', function () { if (ov) { try { close(); } catch (e) { } } });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && /^(k|ㅏ)$/i.test(e.key)) {
      if (document.querySelector('.st-ov, .tw-ov input:focus')) return; // the settings window keeps its own Ctrl+F box
      e.preventDefault(); if (ov) close(); else open('');
    }
  }, true);

  // a 🔎 button in the top bar (so the box can be found without the shortcut)
  function topButton() {
    if (document.getElementById('yfBtn')) return;
    var st = document.querySelector('.top .state'); if (!st) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'yfBtn'; b.className = 'yf-btn'; b.title = '어디서나 찾기 (Ctrl+K)';
    b.innerHTML = '<span>🔎</span><em>찾기</em><kbd>Ctrl K</kbd>'; b.onclick = function () { open(''); };
    st.insertBefore(b, st.firstChild);
  }

  function css() {
    if (document.getElementById('yf-css')) return;
    var s = document.createElement('style'); s.id = 'yf-css';
    s.textContent = '.yf-ov{position:fixed;inset:0;z-index:9500;display:flex;justify-content:center;align-items:flex-start;padding-top:12vh;background:rgba(var(--uin5r, 3, 6, 12), .55);backdrop-filter:blur(2px);animation:yfIn .12s ease-out}'
      + '@keyframes yfIn{from{opacity:0}to{opacity:1}}'
      + '.yf-box{width:min(640px,calc(100vw - 32px));max-height:72vh;display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.55);overflow:hidden}'
      + '.yf-q{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line);font-size:16px}'
      + '.yf-q input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--ink);font:inherit;font-size:16px}'
      + '.yf-q input::placeholder{color:var(--faint)}'
      + '.yf-box kbd{font:700 11px/1 inherit;padding:3px 6px;border-radius:5px;border:1px solid var(--line);border-bottom-width:2px;color:var(--muted);background:var(--soft)}'
      + '.yf-list{overflow:auto;padding:6px 8px 8px;min-height:120px}'
      + '.yf-g{margin:8px 8px 4px;font-size:11px;font-weight:800;color:var(--faint);letter-spacing:.02em}'
      + '.yf-it{display:flex;align-items:center;gap:10px;width:100%;padding:7px 10px;border:0;border-radius:9px;background:none;text-align:left;color:var(--ink);min-height:44px}'
      + '.yf-it.on{background:var(--soft);box-shadow:inset 3px 0 0 var(--acc)}'
      + '.yf-r{position:relative;display:flex;align-items:center}.yf-r .yf-it{flex:1;min-width:0}.yf-c{flex:none;display:inline-flex;margin-left:8px;border:1px solid var(--line);border-radius:6px;overflow:hidden}.yf-c button{all:unset;box-sizing:border-box;cursor:pointer;padding:0 11px;height:32px;line-height:32px;font-size:13px;font-weight:700;color:var(--ink);white-space:nowrap}.yf-c button+button{border-left:1px solid var(--line)}.yf-c button[aria-pressed=true]{background:#f2b134;color:#1d1403}.yf-c button:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}'
      + '.yf-ic{width:30px;height:30px;flex:none;display:grid;place-items:center;font-style:normal;font-size:17px;border-radius:8px;background:var(--soft)}'
      + '.yf-it.on .yf-ic{background:var(--panel)}'
      + '.yf-face{width:30px;height:30px;flex:none;border-radius:50%;overflow:hidden}.yf-face img{width:100%;height:100%;object-fit:cover}'
      + '.yf-t{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px}.yf-t b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yf-t small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yf-t mark{background:rgba(var(--acc-rgb),.28);color:inherit;border-radius:3px;padding:0 1px}'
      + '.yf-go{font-style:normal;font-size:12px;color:var(--muted);flex:none}'
      + '.yf-pr{font-style:normal;font-size:12px;font-weight:800;color:var(--uic3_17_1, #f2c14e);display:flex;align-items:center;gap:4px;flex:none}'
      + '.yf-empty{padding:26px 12px;text-align:center;color:var(--muted)}.yf-empty small{display:block;margin-top:4px;color:var(--faint)}'
      + '.yf-foot{display:flex;gap:14px;margin:0;padding:8px 14px;border-top:1px solid var(--line);font-size:12px;color:var(--faint)}.yf-foot span{display:flex;gap:4px;align-items:center}.yf-n{margin-left:auto}'
      + '.yf-btn{display:flex;align-items:center;gap:6px;padding:4px 8px 4px 10px;border:1px solid var(--line);border-radius:999px;background:var(--soft);color:var(--muted);font-size:13px;font-weight:700}'
      + '.yf-btn em{font-style:normal}.yf-btn kbd{font:700 11px/1 inherit;padding:3px 5px;border-radius:5px;border:1px solid var(--line);color:var(--faint)}.yf-btn:hover{color:var(--ink);border-color:rgba(var(--acc-rgb),.5)}'
      + '@media (max-width:1100px){.yf-btn em,.yf-btn kbd{display:none}}';
    document.head.appendChild(s);
  }

  Y.find = { words: WORDS, open: open, close: close, add: function (fn) { if (typeof fn === 'function') providers.push(fn); }, _search: search, _cho: cho };
  Y.mods.find = { tick: function () { css(); topButton(); }, open: open };
})();
