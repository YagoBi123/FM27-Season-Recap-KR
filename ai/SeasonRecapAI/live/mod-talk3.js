/* talk3 · event selectors. Call only on a released turn. No timers or storage writes. */
(function (Y) {
'use strict';
var T = {}, choices = new Map();
function num(v) {
  return (typeof v === 'number' || typeof v === 'string' && !!v.trim()) && Number.isFinite(+v) && +v >= 0;
}
function count(v) { return num(v) && Number.isInteger(+v); }
T.pick = function (s, seed) {
  var a = s;
  if (typeof s === 'string') {
    a = choices.get(s);
    if (!a) { a = s.split('|'); choices.set(s,a); }
  }
  return a[Math.abs(seed | 0) % a.length];
};
T.added = function (m) {
  var p = m.period || '', t = m.time || '';
  if (/half.?time|full.?time|shoot|penalt|extra.?time|승부|종료|연장/i.test(p)) return false;
  if (/^(45|90)\s*\+\s*[1-9]/.test(t) || /added|stoppage|추가시간/i.test(p)) return true;
  return /first.?half|^1h$|^전반/i.test(p) && /^4[5-9]:|^5\d:/.test(t) ||
    /second.?half|^2h$|^후반/i.test(p) && /^(9\d|10[0-4]):/.test(t);
};
T.flow = function (m, mh) {
  var a = mh ? m.hStats : m.aStats, b = mh ? m.aStats : m.hStats;
  if (!a || !b) return '';
  var u = a.TotalPossession, t = b.TotalPossession;
  var pos = num(u) && num(t) && +u <= 100 && +t <= 100 && Math.abs(+u + +t - 100) <= 1 ? u - t : 0;
  var sh = count(a.TotalShots) && count(b.TotalShots) ? a.TotalShots - b.TotalShots : 0;
  var x = num(a.ExpectedGoals) && num(b.ExpectedGoals) ? a.ExpectedGoals - b.ExpectedGoals : 0;
  if (pos >= 18 && sh <= -2) return 'sterileU';
  if (pos <= -18 && sh >= 2) return 'sterileT';
  if (Math.abs(x) >= .65) return x > 0 ? 'xgU' : 'xgT';
  if (Math.abs(sh) >= 4) return sh > 0 ? 'shotU' : 'shotT';
  return pos >= 18 ? 'posU' : pos <= -18 ? 'posT' : '';
};
function rival(d,m,mh) {
  var o = mh ? m.away : m.home;
  if (!d || !o) return 0;
  var r = Y.rivalOf && Y.rivalOf(d,o);
  if (r && r.tier === 'derby' || d.rivalsFierce && d.rivalsFierce.indexOf(o) >= 0) return 2;
  return r && /^(fm|born)$/.test(r.tier) || d.rivals && d.rivals.indexOf(o) >= 0 ? 1 : 0;
}
T.derby = function (d,m,mh) { return !!rival(d,m,mh); };
T.local = function (d,m,mh) { return rival(d,m,mh) === 2; };
// Today's pre-match table only. Require both sides of a moving cut and a live league fixture.
T.race = function (d,m,mh) {
  var rows = d && d.table, st = d && d.status, n = rows && rows.length;
  if (!st || !count(st.remaining) || st.remaining < 1 || st.remaining > 4 || !(n >= 4) ||
      st.size && +st.size !== n || !Y.mcLeagueMatch || !Y.mcLeagueMatch(d,m)) return '';
  var at = [], me = 0, opp = false, up = 0, down = n;
  for (var i = 0; i < n; i++) {
    var r = rows[i], p = r && +r.pos;
    if (!r || !r.team || !count(r.points) || !Number.isInteger(p) || p < 1 || p > n || at[p]) return '';
    at[p] = r;
    if (r.mine) { if (me || !(r.played > 0)) return ''; me = p; }
    else if (r.team === (mh ? m.away : m.home)) opp = true;
    if (r.zone === 'up') up = Math.max(up,p);
    if (r.zone === 'down' || r.zone === 'relegation') down = Math.min(down,p-1);
  }
  if (!me || !opp) return '';
  for (i=2; i<=n; i++) if (+at[i].points > +at[i-1].points) return '';
  function close(c) {
    if (!c || c >= n || me !== c && me !== c+1) return false;
    var gap = at[c].points - at[c+1].points;
    return gap >= 0 && gap <= 3;
  }
  return close(1) ? 'top' : close(up) ? 'up' : close(down) ? 'down' : '';
};
T.player = function (d,m,mh,kind) {
  var a = mh ? m.hMen : m.aMen, u = mh ? m.hs : m.as;
  if (!a || !d || !count(u) || !count(mh ? m.as : m.hs)) return '';
  var sq = d.squad, med, name = '', sum = 0;
  if (kind === 'return' && Y.loadJson && Y.careerKey) med = (Y.loadJson(Y.careerKey(d,'medret'),{}) || {}).back;
  var min = Y.mcMinute && Y.mcMinute(m);
  for (var i = 0; i < a.length; i++) {
    var z = a[i];
    if (!z) continue;
    if (count(z.goals)) sum += +z.goals;
    if (!z.name || z.red || z.gone || z.off != null || z._mtOff || z.on > min || z.injured) continue;
    if (kind === 'risk' && (z.yellow === true || z.yellow === 1)) return z.name;
    if (kind === 'multi' && count(z.goals) && z.goals >= 2) name = z.name;
    if (kind !== 'return' && kind !== 'first' || !sq) continue;
    if (kind === 'first' && (!count(z.goals) || +z.goals !== 1 || !m.comp || /친선|friendl|프리시즌|pre-?season|testimonial/i.test(m.comp))) continue;
    if (kind === 'return' && (!med || !med[z.name])) continue;
    var q = null;
    for (var j = 0; j < sq.length; j++) if (sq[j] && sq[j].name === z.name) {
      if (q) { q = null; break; }
      q = sq[j];
    }
    if (!q) continue;
    if (kind === 'first' && count(q.goals) && +q.goals === 0) name = z.name;
    if (kind === 'return' && !q.injured) {
      var r = med[z.name], end = Date.parse(r.d), age = Date.parse(m.date) - end;
      if (age >= 0 && age <= 7*864e5 && end - Date.parse(r.from) >= 28*864e5) return z.name;
    }
  }
  return sum <= +u ? name : '';
};
  // Top window. These are card bodies, not another ticker.
  (function () {
    var lines = {
      clock:'다음 공격의 주인공은|어느 쪽이 먼저 공간을 찾을까|다음 승부처는 어디일까|두 팀의 다음 선택은|공수 전환에 쏠리는 시선|승부를 바꿀 장면은',
      open:'누가 먼저 골문을 열까|아직은 득점 없이|선제골을 노리는 양 팀|득점 없이 흐르는 초반|첫 골을 기다리는 두 팀|균형을 깰 쪽은',
      lead:'우리 팀이 앞서 갑니다|리드를 지켜낼 수 있을까|스코어는 우리 쪽|추격을 뿌리칠 수 있을까|리드를 잡은 우리 팀|추가골로 달아날 기회는',
      far:'승부는 사실상 끝|넉넉한 리드로 마무리|우리 쪽으로 기운 승부|이대로 끝내면 된다|여유 있는 막판|승리까지 얼마 안 남았다',
      draw:'다음 골이 갈림길|균형을 깰 팀은|아직 갈리지 않은 승부|점수는 나란히|앞서갈 기회는 누구에게|동점에서 맞선 두 팀',
      trail:'우리가 따라갈 차례|리드를 쥔 상대|추격이 필요한 우리 팀|상대가 앞서 갑니다|승부를 뒤집을 수 있을까|반격이 필요한 시간',
      close:'한 골 차를 지킬 수 있을까|동점골을 막아야 할 시간|승부를 가를 수비 집중력|한 골 앞, 버텨낼까|살얼음판 같은 리드|상대의 막판 추격을 막아낼까',
      chase:'동점까지 한 골|한 번이면 원점|동점골이 절실한 시간|따라잡을 기회는|한 골이면 따라잡는다|동점 기회가 올까',
      addD:'마지막까지 팽팽한 승부|추가시간에 갈릴까|끝까지 나란히|극적인 결승골이 나올까|추가시간의 주인공은|막판 균형을 깰 팀은',
      equal:'동점골로 승부 원점|다시 맞춘 균형|따라붙었다, 동점|동점으로 돌린 한 방|추격 끝에 동점|우리의 응답, 동점골',
      caught:'동점골 허용|다시 원점으로|리드를 놓친 우리 팀|균형을 되찾은 상대|상대의 추격에 동점|동점이 된 승부',
      go:'우리가 앞서 갑니다|리드를 가져온 한 골|균형을 깬 한 방|앞서 나가는 우리 팀|리드를 잡았습니다|승부의 균형이 우리 쪽으로',
      concede:'리드를 내준 우리 팀|상대가 앞서 갑니다|한 골 차로 뒤진 우리 팀|균형을 깬 상대의 한 골|상대에 리드 허용|이제 우리가 쫓아갈 차례',
      cut:'한 골 따라붙습니다|점수 차를 좁힌 우리 팀|추격의 불씨를 살린 골|점수 차를 줄인 한 방|추격의 발판을 놓다|상대 리드를 한 골 줄입니다',
      narrow:'상대가 한 골 따라옵니다|한 골 줄어든 리드|상대의 추격골|점수 차를 좁힌 상대|추격을 허용한 우리 팀|추격골 허용, 리드는 유지',
      plus:'한 골 더 달아납니다|점수 차를 더 벌린 한 방|리드를 늘린 추가골|한 걸음 더 달아난 우리 팀|격차를 벌린 추가 득점|한 골을 더 보탭니다',
      minus:'추가 실점으로 벌어진 격차|한 골 더 달아난 상대|더 멀어진 동점|추격이 더 어려워집니다|점수 차를 벌린 상대|격차를 벌린 상대 추가골',
      first:'이번 시즌 첫 골|시즌 첫 득점 신고|마침내 시즌 첫 골|시즌 첫 골을 기록합니다|올 시즌 처음 연 골문|오늘이 시즌 첫 득점',
      multi:'오늘 멀티골|또 한 번 골망을 흔듭니다|다시 터진 득점포|한 경기 멀티골 기록|한 경기 여러 골을 기록합니다|득점자 명단에 다시 오른 이름',
      back:'부상을 털고 그라운드로|부상 뒤 돌아온 얼굴|다시 잔디를 밟은 복귀 선수|부상 공백을 딛고 출전|부상 뒤 반가운 복귀|그라운드에 돌아온 이름',
      risk:'한 장 더 받으면 퇴장|두 번째 경고 주의|태클에 신중해야 할 때|추가 경고는 곧 퇴장|경고를 안고 뛰는 중|다음 경고가 위험합니다',
      red:'레드카드로 퇴장|퇴장으로 경기 마감|그라운드를 떠납니다|퇴장 판정|끝까지 뛸 수 없게 됐습니다|퇴장이 선언됐습니다',
      sub:'교체로 그라운드에|벤치에서 나온 새 카드|어떤 변화를 만들까|새로 투입된 얼굴|교체로 합류|교체 투입, 활약은 어떨까',
      rival:'라이벌전의 향방은|자존심이 걸린 맞대결|맞수와의 한판|물러서기 어려운 승부|맞수끼리 만난 오늘|라이벌전, 누가 웃을까',
      top:'선두 싸움의 변수|정상을 향한 승점 경쟁|선두권 판도가 걸린 경기|맨 윗자리의 향방은|선두 경쟁에 쏠린 눈|정상 다툼의 분수령',
      up:'승격을 향한 승점 싸움|승격 경쟁의 분수령|상위 리그로 향할 팀은|승격권 싸움의 변수|승격을 놓고 벌이는 경쟁|승격권 판도가 걸린 승부',
      down:'잔류 싸움의 분수령|강등을 피할 팀은|잔류를 위한 승점 싸움|강등권의 향방은|강등을 피하기 위한 승부|잔류 경쟁의 갈림길',
      pos:'점유율 우위|볼 점유 우세|공 소유에서 우위|점유율에서 앞서|공을 더 오래 소유|볼 소유 시간 우위',
      shot:'슈팅 수 우위|슈팅 시도 우세|슈팅을 더 많이 시도|슈팅 횟수에서 앞서|슈팅 수에서 우세|골문을 더 많이 두드려',
      xg:'기대 득점 우위|누적 xG 우세|기대 득점에서 앞서|xG가 더 높아요|누적 기대 득점 우세|기대 득점 격차 벌려',
      sterile:'점유는 앞서도 슈팅 열세|공은 더 오래, 슛은 더 적게|점유율과 반대인 슈팅 수|점유율에 비해 적은 슈팅|점유율 우세, 슈팅은 밀려|점유 우위에도 슈팅은 적어',
      push:'공격 주도권|흐름 우세|공세에서 우위|공격 지표 우세|공격에서 한발 앞서|공격 흐름 우위',
      even:'공격 흐름은 비슷|공세 차이 미미|공격 지표 대등|뚜렷한 우세 없이|흐름은 대등|엇비슷한 흐름'
    };
    Object.keys(lines).forEach(function (k) { lines[k] = lines[k].split('|'); });
    T.cardWord = function (key, seed) { return T.pick(lines[key], seed); };
    T.card = function (c, ev, S, H, off, fj) {
      var m = c.m, d = c.d, h = c.mh, n = c.min, a = c.sc.us, b = c.sc.th;
      if (c.scoreHeld || !n || !m.live || m.done || m.replay === true || m.replay === 'True' ||
          /half.?time|full.?time|penalt|shoot/i.test(m.period) || !m.time || /^0+(?::0+)?$/.test(m.time)) return;
      var known = count(m.hs) && count(m.as);
      if (known && (a !== +(h ? m.hs : m.as) || b !== +(h ? m.as : m.hs))) return;
      var key = '', group = 'live', tag = '흐름', title = '', slot = '', them = false;
      var goal = ev && ev.goal, who = ev && ev.name, diff = a - b;
      var gap = diff ? Math.abs(diff) + (diff > 0 ? '골 앞' : '골 뒤') : '동점';
      var where = (m.mineHome === h || (h ? m.home : m.away) === d.club && d.club) ? h ? '홈' : '원정' : '';
      var period = m.period || '', first = /first|1st|^전반|^1h$/i.test(period), second = /second|2nd|^후반|^2h$/i.test(period);
      var phase = T.added(m) ? (first ? '전반 ' : second ? '후반 ' : '') + '추가시간'
        : /extra/i.test(period) ? '연장' : n <= 12 ? '경기 초반'
        : first && n >= 39 ? '전반 막판' : second && n <= 54 ? '후반 초반' : n >= 78 ? '경기 막판' : '';
      var late = n >= 78 && !/extra/i.test(period);
      var score = diff > 0 ? late && diff === 1 ? 'close' : diff >= 3 && n >= 70 ? 'far' : 'lead'
        : diff < 0 ? late && diff === -1 ? 'chase' : 'trail' : n <= 12 && !a ? 'open' : late && T.added(m) ? 'addD' : 'draw';
      var side = where ? '우리 팀 · ' + where : '우리 팀', value = a + '–' + b, sub = gap;
      if (!known) {
        if (ev || off.live) return;
        key = 'clock'; title = '경기 진행 중'; side = '경기 상황'; value = phase || '진행 중'; sub = where;
      } else if (ev) {
        if (off.sit) return;
        group = 'sit';
        if (goal) {
          if (fj && goal.ours && who && (S.subMin[who] || ev.today > 1)) return;
          them = !goal.ours;
          if (ev.one !== true) return;
          tag = them ? '실점' : a + b === 1 ? '선제골' : diff === 0 ? '동점골' : diff < 0 ? '추격골' : diff > 1 ? '추가골' : '득점';
          key = them ? (diff === 0 ? 'caught' : diff > 0 ? 'narrow' : diff === -1 ? 'concede' : 'minus')
                     : (diff === 0 ? 'equal' : diff < 0 ? 'cut' : diff === 1 ? 'go' : 'plus');
          if (goal.ours && who && ev.today <= a) {
            if (ev.today > 1 && T.player(d,m,h,'multi') === who) key = 'multi';
            if (ev.today === 1 && T.player(d,m,h,'first') === who) key = 'first';
          }
          if (them) who = '';
          // Keep the existing league race on a regular, non-critical goal.
          if (key === 'plus' && !late && who && !fj && d.stats && Array.isArray(d.stats.league) &&
              d.stats.league.some(function (g) { return g && /득점|골|goal/i.test(g.title) && g.rows && g.rows.length > 1 &&
                g.rows.some(function (r) { return r && r.name === who && count(r.value); }); })) return;
        } else {
          if (!who) return;
          if (ev.k === 'yellow') { key = 'risk'; tag = '경고'; }
          if (ev.k === 'red_us') { key = 'red'; tag = '퇴장'; }
          if (ev.k === 'sub_in') {
            if (who === T.player(d,m,h,'return')) { key = 'back'; tag = '복귀'; }
            else {
              if (!late && d.squad && d.squad.some(function (p) { return p && p.name === who && p.apps > 0 && count(p.goals); })) return;
              key = 'sub'; tag = '교체';
            }
          }
        }
        slot = key + ':' + (who || '') + ':' + n;
        if (who) title = H.cleanName(who).split(' ').pop().slice(0,16);
      } else {
        if (fj && (n >= 25 && n <= 29 || n >= 70 && n <= 74)) return;
        if (n <= 20 && !off.rival && !S.shown.t3rival && T.derby(d,m,h)) {
          key = 'rival'; group = 'rival'; tag = T.local(d,m,h) ? '더비' : '라이벌';
          title = c.oppName.slice(0,16);
        } else if (phase && !off.live && !S.shown['t3' + phase]) {
          key = score; slot = phase;
        } else if (n >= 56 && !off.season && !S.shown.t3table && (key = T.race(d,m,h))) {
          slot = 'table'; group = 'season'; tag = '순위';
        } else if (!off.live && n <= 30 && !S.shown.t3back && (who = T.player(d,m,h,'return'))) {
          key = 'back'; tag = '복귀'; title = H.cleanName(who).split(' ').pop().slice(0,16);
        } else {
          var o = c.old;
          if (off.num || n < 10 || !o || o.mh !== h || o.usGoals !== a || o.theirGoals !== b ||
              !(o.min <= n && o.min >= n - 3) || (S.shown.t3last && n - S.shown.t3last < 6)) return;
          var flow = T.flow({hStats:o.us,aStats:o.th},true);
          if (!flow) return;
          them = flow.endsWith('T');
          key = flow.slice(0,-1); slot = flow;
          group = 'num'; tag = '흐름';
          title = o.min + '분 기준';
          var k = key === 'xg' ? 'ExpectedGoals' : key === 'pos' ? 'TotalPossession' : 'TotalShots';
          side = key === 'xg' ? 'xG' : key === 'pos' ? '점유율 %' : '슈팅';
          value = key === 'xg' ? o.us[k].toFixed(2) + '–' + o.th[k].toFixed(2) : Math.round(o.us[k]) + '–' + Math.round(o.th[k]);
          sub = '우리 팀 – 상대';
        }
      }
      var id = 't3' + (slot || key);
      if (!lines[key] || S.shown[id]) return;
      var seed = n + a * 3 + b;
      for (var j = 0; j < S.id.length; j++) seed = (seed * 31 + S.id.charCodeAt(j)) >>> 0;
      for (var i = 0; i < 6; i++) {
        var text = T.cardWord(key, seed + i);
        if (!S.shown['t3/' + text]) break;
      }
      if (i === 6) return;
      S.shown[id] = S.shown['t3/' + text] = 1;
      if (key === 'back') S.shown.t3back = 1;
      var said = group === 'num' ? (them ? '상대 ' : '우리 팀 ') + text : text;   // who is ahead belongs in the large line (PC 12-28)
      if (group === 'num') S.shown.t3last = n;
      title = !known ? where || title : title ? title + (phase && group !== 'num' ? ' · ' + phase : '') : (phase || where || '현재') + ' · ' + gap;
      return { _id:'t3' + key, _cat:group, _col:them ? c.T.col : c.U.col, _opp:c.T.col,
        tag:tag, t:H.esc(title), l1:'<em>' + said + '</em>', l2:'', them:them,
        goal:goal || undefined, goalMin:ev && ev.goalMin, pic:{type:'kv',k:side,v:value,sub:sub},
        op4:{ko:tag,ctx:title,big:said} };
    };
  })();
  // Fan templates stay under the existing text, name, width and career-history gates.
  (function () {
    var p = {
      derbyWin:'라이벌전 이긴 맛이 이거지|상대가 상대라 더 기쁘네|이 경기 잡은 건 두고두고 얘기함|이겼으니 단톡방 좀 다녀올게|오늘 자랑해도 되는 날 맞지|저 팀 잡으니 속이 다 시원함',
      derbyLose:'다른 팀도 아니고 여기에 지네|라이벌전 패배라 더 속상하다|다음에 만나면 꼭 갚아 주자|저 팀한테 진 게 제일 쓰리네|이 경기 진 건 오래갈 것 같다|오늘은 단톡방 알림 끈다',
      addedHalf:'전반 추가시간에도 집중|전반 끝나기 전에 찬스 한 번만|전반 추가시간 들어갔네|아직 전반 안 끝났다 조심|전반 막판이라 더 신경 쓰임|전반 휘슬 전까지 공 잘 잡자',
      home:'홈에서 먼저 웃자|안방이니 기선부터 잡았으면|홈경기엔 괜히 더 기대됨|홈 유니폼 꺼내 왔다|홈에서 첫 골 누가 넣을까|이런 날 홈에서 이겨야지',
      away:'원정길 가볍게 돌아오자|원정이라 초반이 더 걱정돼|원정만 오면 왜 내가 긴장함|오늘 원정에서 사고 한번 치자|원정 선제골 기대해 본다|원정이라 출발이 중요할 듯',
      derby:'이 경기 끝나면 단톡방 볼게|라이벌전은 그냥 이기자|저 팀 만나면 유독 떨림|내일 서로 눈치 좀 보겠는데|다른 날 몰라도 오늘은 잡자|라이벌전은 첫 골이 무섭더라',
      top:'선두 싸움에 이 경기가 크네|이러니 맨 위부터 보게 되지|맨 윗자리 욕심나는데|선두권은 진짜 숨 막히네|선두 다툼에 맘 편할 날이 없네|정상 싸움은 골득실도 신경 쓰여',
      up:'승격 얘기 나오니 잠이 다 깬다|나만 승격권 계산 중이냐|승격권 걸리니까 떨린다|승격 경쟁에 이 경기 크지|승격하려면 오늘이 중요해|승격 생각만 해도 심장 뜀',
      down:'잔류 때문에 순위표를 못 닫겠음|강등권부터 확인하는 중|잔류하자 제발|강등권 싸움 너무 살 떨린다|잔류 걸리니 시간이 다르네|다음 시즌에도 여기 있고 싶다',
      first:'{g} 시즌 첫 골이다!|시즌 마수걸이 축하해 {g}|드디어 {g} 시즌 첫 득점|{g} 이번 시즌 골맛 봤네|{g} 시즌 첫 골 저장해 둬야지|이번 시즌 첫 골 어때 {g}!',
      multi:'{g} 또 너야 ㅋㅋ|오늘 {g} 멀티골 미쳤다|{g} 혼자 몇 골을 넣는 거야|또 {g}! 오늘 날이네|득점란에 {g} 또 찍힘|{g} 오늘 골 넣는 재미 들렸다',
      back:'{p} 다시 뛰는 거 보니 좋다|{p} 복귀 진짜 기다렸다|다시 보니 반갑네 {p}|{p} 이제 아프지 말자|복귀한 {p} 무리만 안 했으면|{p} 돌아왔다 박수부터',
      risk:'경고 있는 {p} 조심하자|{p} 태클할 때마다 쫄릴 듯|{p} 카드 한 장 안고 가네|{p} 이제 경합이 좀 걱정됨|{p} 두 번째 옐로만 피하자|{p} 경고가 계속 눈에 밟힌다',
      posU:'점유율 {poss}%면 꽤 잡았네|공은 우리가 더 오래 갖네|이 점유율로 찬스 좀 더 보자|볼 소유는 우리 쪽이 우세|점유율 보고 고개 끄덕임|공 잡는 시간은 우리 쪽이 길어',
      posT:'공 좀 오래 갖고 있자|우리 점유율 {poss}%래|저쪽이 공을 꽤 오래 돌리네|공 따라가는 쪽이 힘들 텐데|점유율 보니 역습 기대된다|공 소유는 확실히 상대 쪽',
      shotU:'슈팅 수 차이 꽤 나는데|우린 {sh}개 저긴 {osh}개|많이 때린 건 우리 쪽이지|슈팅 숫자 보니까 든든하다|슈팅 수는 우리가 확실히 위|저쪽보다 슛은 훨씬 많네',
      shotT:'허용한 슈팅이 벌써 {osh}개|이젠 우리도 좀 때리자|상대 슈팅 수 은근 신경 쓰임|저쪽이 슛은 훨씬 많이 찼어|슈팅 수 차이 좀 줄여야겠는데|슈팅 우리 {sh} 상대 {osh}',
      xgU:'기대득점 차이 좀 봐|xG 우리 쪽이 확 높네|기대득점은 우리가 앞서고 있음|우리 xG 벌써 {xg}네|기회는 우리가 더 좋았나 봐|기대득점 {xg} 대 {oxg} ㄷㄷ',
      xgT:'상대 xG 보고 좀 놀람|기대득점이 꽤 밀리네|저쪽 xG {oxg}라 불안하다|상대 기회가 더 좋았나 봐|기대득점은 상대 우세네|상대 xG 더 안 올랐으면',
      sterileU:'점유는 앞서는데 슛이 밀려|공 가진 만큼 때려 봤으면|점유율 보고 슈팅 수 보고 한숨|공은 우리 건데 슛은 저쪽이네|이 점유율에 슈팅이 아쉽다|공 돌리다 끝나면 안 돼',
      sterileT:'저쪽이 쥐고 우리가 때리네|점유 밀려도 슛이 더 많아|공은 좀 덜 잡아도 슛은 우리가|슈팅 수 보니 점유율 잊었음|소유는 상대가 슈팅은 우리가|점유는 밀리는데 슛은 앞서네',
      early:'아직 탐색전인가|첫 골 보고 커피 타러 간다|초반에 먼저 찌르자|초반부터 좀 몰아붙이면 좋겠다|시작부터 왜 이렇게 긴장되냐|일찍 하나 터지면 편한데',
      close:'전반 끝나기 전에 하나만|쉬러 가기 전에 집중|전반 막판이 은근 무섭더라|지금 넣으면 전반 딱 좋은데|전반 끝날 때까지 긴장 풀지 말자|물 뜨러 가기엔 좀 이른가',
      restart:'후반에도 슛 좀 보고 싶다|쉬고 왔으니 템포 좀 올리려나|후반 초반에 흐름 잡자|후반 시작이 제일 신경 쓰여|후반에 뭐 달라진 거 있어?|후반 초반부터 눈 크게 뜨고 봄',
      nil:'아직 양쪽 다 골이 없구나|골 소식 기다리다 목 빠진다|선제골 터지면 확 열릴 듯|누가 먼저 골문 열어 줄래|첫 골 나오면 나 좀 불러 줘|이대로 득점 없이 가기엔 아깝다',
      even:'서로 골 넣고 비기니까 더 아쉽네|주고받았으니 다음 골은 우리 거|동점 됐다고 마음이 편하진 않네|양쪽 다 넣긴 넣었는데|이제 한 골이면 앞선다|또 골 나오면 우리였으면',
      one:'한 골 차는 진짜 모르겠어|한 골 앞서니 더 신경 쓰여|한 골 더 있어야 숨 좀 쉬겠다|한 골 차가 제일 무섭더라|딱 한 골 차라 손을 못 놓네|리드 중인데 왜 내가 초조해',
      two:'두 골 차! 이 맛에 보지|한 골 더 벌리면 소원이 없겠다|두 골 앞서도 아직은 봐야지|두 골 차면 좀 놓고 봐도 되냐|한 골 내줘도 리드긴 해|두 골 여유 있을 때 더 가 보자',
      many:'이렇게 앞서면 벤치도 궁금해|지금 점수는 캡처해 둬야지|점수 꽤 벌어졌네|이 정도 리드면 숨 좀 쉬겠다|나 이제 좀 앉아서 볼게|이렇게 벌려 놓고 보니 편하다',
      chase:'한 골만 넣으면 원점|따라잡는 데 딱 한 골이다|동점골 들어가면 소리 지른다|한 골 차가 이렇게 먼가|한 골 따라갈 수 있지?|지금 필요한 건 동점골이야',
      trail:'두 골 차라 일단 하나부터|하나 넣고 한 골 차 만들자|두 골이면 못 따라갈 것도 없지|한 골 넣어도 더 필요하네|두 골 뒤지니 속이 탄다|일단 한 골 차로만 좁혀 보자',
      far:'한 골씩 따라가야지 뭐|이렇게 벌어지니 좀 막막하네|그래도 만회골은 보고 싶다|점수는 멀어도 난 안 나간다|격차가 크긴 큰데 힘 좀 내 줘|많이 뒤져도 응원은 해야지',
      addW:'추가시간이다 끝까지 버텨|이제 시계 말고 휘슬만 기다림|추가시간엔 공만 돌려도 좋다|이대로 추가시간만 넘기자|막판까지 공 잘 간수하자|끝났냐고 묻지 마 아직 떨려',
      addD:'추가시간에 승부 보자|여기서 넣으면 진짜 못 잔다|막판 한 골 누가 넣으려나|추가시간까지 동점이라니|혹시 극장골 나오는 거냐|이제 넣으면 내가 울지도 몰라',
      addL:'추가시간인데 공 좀 앞으로|지금은 진짜 초가 아깝다|마지막 기회 한 번만 줘|추가시간에도 골은 나온다|막판에 한 번만 더 가 보자|아직 안 끝났다 제발',
      rally:'아까 놓친 게 이제야 잊힌다|아까 찬스 생각 중에 골 ㅋㅋ|놓치더니 결국 넣었어!|아까 아쉬웠던 거 다 풀림|그 기회 날렸을 때만 해도 와|좀 전엔 아쉬웠는데 이젠 박수',
      warning:'좀 전에 위험하더니 결국…|아까 그 찬스부터 불안했어|한숨 돌리자마자 먹혔다|좀 전에 가슴 쓸어내렸는데|아까 살았다고 좋아했더니|불안하더라니 진짜 들어가네',
      lateGoal:'와 이 시간에 우리가 앞선다|이게 막판에 터지네|나 방금 시계부터 확인했다|지금 넣은 거 진짜 크다|이 시간에 리드라니 소름|다들 아직 보고 있지? 앞선다!',
      lateTie:'막판에 동점이라니 ㅠ|이걸 따라잡네 진짜|다시 동점! 나 안 나가길 잘함|마지막까지 본 보람 있다 동점!|늦게라도 따라잡았구나|이 시간에 동점골이 터지네',
      lateCaught:'막판에 동점 허용이라니|이 시간에 원점이냐…|아 이걸 막판에 따라잡히네|지금 동점 되니까 더 아쉽다|막판에 리드 놓쳤네|거의 다 왔는데 동점이라니',
      lateLoss:'막판에 뒤지니 너무 아프다|지금부터 쫓아가야 하네|이 시간에 실점이라니|막판에 따라가려니 급해진다|시간도 없는데 또 힘내 보자|너무 늦게 먹혔다 아…',
      protect:'앞선 상황에 이 교체 괜찮을까|리드 잡고 교체 들어갔다|교체하고 더 굳히려나|새로 들어와서 시간 좀 벌어 줘|교체 뒤에도 리드 지키자|이제 교체까지 했으니 잘 막자',
      push:'뒤지는데 교체가 좀 먹혔으면|들어와서 분위기 바꿔 줘|교체 카드로 추격할 수 있을까|지금 들어오면 골 욕심나겠다|이 교체가 맞아떨어지길|따라가는 골 부탁해요',
      counter:'상대가 많이 찼는데 우리가 앞서|슈팅 수랑 반대로 가네 ㅋㅋ|저쪽 슈팅 보니 리드가 더 귀함|슛은 밀려도 리드는 우리 거|상대 슛 많은데 잘 버텨 줘라|저쪽이 더 때려도 앞선 건 우리',
      waste:'많이 찼는데 리드가 없네|슛은 저렇게 많은데 아깝다|이 슈팅 수에 앞서질 못하네|슈팅은 우세한데 마무리 좀|많이 두드렸는데 더 필요해|우리 슈팅 수 보면 아쉬워 진짜'
    };
    Object.keys(p).forEach(function(k){p[k]=p[k].split('|');});
    function get(k,ok) {
      var a=p[k]; if (!a) return '';
      var n=Math.floor(Math.random()*a.length);
      for(var i=0;i<a.length;i++) {
        var t=a[(n+i)%a.length];
        if(ok(t)) return t;
      }
      return '';
    }
    function named(n,x) {
      return n && x.p && x.p===(Y.lastName?Y.lastName(n):String(n).split(' ').pop());
    }
    T.fan=function(k,w,C,x,ok) {
      var s=C.snap;
      if(!s || !s.scoreOK || C.spW || s.so || w.staff || w.per==='rival' || w.per==='mom' || !x) return '';
      var d=Y.data && Y.data(), m=d && d.liveMatch && d.liveMatch.match, h=s.mh;
      if(!m || m.date+'|'+m.home+'|'+m.away!==C.id || !count(m.hs) || !count(m.as) ||
         +(h?m.hs:m.as)!==s.us || +(h?m.as:m.hs)!==s.ts || x.sc && x.sc!==s.us+'-'+s.ts) return '';
      var u=s.us-s.ts, t=s.min, r=Y.chatLive, idle=/^idle/.test(k), a='';
      if(/^derby/.test(k)) {
        x.t3Rival=!T.local(d,m,h);
        if(!x.t3Rival) return '';
        return get(k,ok);
      }
      if(C.over || s.done || !m.live || m.done) return '';
      if(k==='kick' || k==='rank' || k==='bigLate' || k==='bigHold') {
        if(!x.t3Table && (a=T.race(d,m,h))) x.t3Table=1;
        else if(k==='kick' && !x.t3Rivalry && T.derby(d,m,h)) { x.t3Rivalry=1; a='derby'; }
        else if(k==='kick' && (x.t3Venue||0)<2 && m.home && m.away && !s.us && !s.ts) {
          x.t3Venue=(x.t3Venue||0)+1; a=h?'home':'away';
        }
      } else if(k==='sub' || k==='back') {
        if(!x.t3Back && named(T.player(d,m,h,'return'),x)) {a='back';x.t3Back=1;}
        else if(k==='sub' && u && !x.t3Sub) {a=u>0?'protect':'push';x.t3Sub=1;}
      } else if(k==='yelU' && !x.t3Card && named(T.player(d,m,h,'risk'),x)) {a='risk';x.t3Card=1;}
      else if(k==='goal' && !x.multi) {
        if(!x.t3Who && s.scorerOK && s.t3Scorer && (!x.g || x.g===s.g)) {
          if(T.player(d,m,h,'multi')===s.t3Scorer) a='multi';
          else if(T.player(d,m,h,'first')===s.t3Scorer) a='first';
          x.t3Who=1;
        }
        if(!a && t>=83 && (u===0||u===1) && !x.t3Late) {a=u?'lateGoal':'lateTie';x.t3Late=1;}
        if(!a && !x.t3Chance && r && r.beforeGoal && r.beforeGoal(C,k)) {a='rally';x.t3Chance=1;}
      } else if(k==='conc') {
        if(x.beat===0 && r && r.beforeGoal && r.beforeGoal(C,k)) a='warning';
        if(t>=83 && x.beat===1 && u<=0) a=u?'lateLoss':'lateCaught';
      } else if(k==='domU' || k==='domT') a=T.flow(m,h);
      else if(k==='half2' && !x.t3Restart) {a='restart';x.t3Restart=1;}
      else if(idle || k==='late') {
        var add=T.added(m), first=/first.?half|^1h$|^전반/i.test(s.per);
        if(add) a=first || /^45\s*\+/.test(m.time)?'addedHalf':u>0?'addW':u<0?'addL':'addD';
        else if(first && t>=39) a='close';
        else if(t>=46 && t<=53 && /second.?half|^2h$|^후반/i.test(s.per)) a='restart';
        else if(t>0 && t<12 && !s.us && !s.ts) a='early';
        if(!a && idle && t>=12 && (/^(stat|tac|caster|press)$/.test(w.per) || Math.random()<.52)) {
          a=T.flow(m,h);
          if(a==='shotU' && u<=0) a='waste';
          if(a==='shotT' && u>0) a='counter';
        }
        if(idle && a && C.seen && C.seen.t3Topic===a && t-C.seen.t3At<7) return '';
        var line=get(a,ok);
        if(line) { if(idle && C.seen) {C.seen.t3Topic=a;C.seen.t3At=t;} return line; }
        if(!idle && x.t3Gap) return '';
        x.t3Gap=1;
        a=u===1?'one':u===2?'two':u>2?'many':u===-1?'chase':u===-2?'trail':u<0?'far':s.us?'even':'nil';
      }
      if(idle && a && C.seen && C.seen.t3Topic===a && t-C.seen.t3At<7) return '';
      var out=get(a,ok);
      if(out && idle && C.seen) {C.seen.t3Topic=a;C.seen.t3At=t;}
      return out;
    };
  })();
  // Only called on a released event or a quiet, eligible match minute.
  (function () {
    var play = {
      keep: '급한 전진 패스는 줄여요.|공을 돌리며 템포를 낮춰 보죠.|가까운 패스로 시간을 벌어요.|패스할 곳부터 만들어 둬요.|빈 쪽으로 돌려서 한숨 돌리죠.|공을 잡으면 동료가 올라올 때까지 기다려요.',
      cover: '중앙부터 좁혀 볼까요?|박스 앞에 빈틈을 주지 말아요.|뒷공간을 먼저 살피죠.|측면으로 몰아서 각을 줄여요.|수비와 중원 사이를 좁혀요.|첫 경합 뒤에 떨어질 공까지 챙기죠.',
      find: '반대편으로 한 번 돌려 보죠.|수비 사이로 뛰는 선수를 찾아봐요.|공 없는 쪽에서 먼저 움직여 줘야 해요.|침투에 맞춰 패스를 넣어 보죠.|측면에서 안으로 접어 주는 건 어때요?|박스 앞에서 짧게 주고받아 봐요.',
      urgent: '공을 따면 곧장 앞으로 가죠.|문전으로 뛰어들 선수가 더 필요해요.|전방으로 보내고 흘러나올 공을 노려요.|이제는 박스 안에 숫자를 늘리죠.|측면이 열리면 바로 올려 봐요.|길게 돌리기보다 일찍 넣어 보죠.',
      break: '공을 따면 빈 측면부터 봐요.|전방에 공을 받아 줄 선수를 남겨요.|무리하게 달려들기보다 패스 길부터 막죠.|돌아서 나갈 길을 열어 둬요.|전방으로 연결할 패스 길부터 찾아요.|상대가 올라온 뒤를 노려 볼까요?',
      rest: '주전 교체를 생각해 볼까요?|많이 뛴 선수부터 쉬게 해 줘요.|벤치에 기회를 줘도 되겠어요.|교체 여유가 있다면 체력을 아껴요.|주전들의 체력을 살필 때예요.|무리시키기보다 교체를 검토해 보죠.',
      card: '무리한 태클은 아끼죠.|협력 수비로 부담을 덜어 줘요.|태클보다 길목부터 막게 해요.|뒷공간을 동료가 받쳐 주면 좋겠어요.|경합 부담이 크면 교체도 생각해 봐요.|달려들지 말고 거리를 두는 편이 안전해요.',
      back: '출전 시간을 나눠 보는 건 어때요?|오늘은 특히 체력을 살펴요.|무리하기 전에 교체를 생각해 두죠.|체력이 떨어지면 쉬게 해 줘요.|강한 압박을 계속 맡길지는 지켜보죠.|교체할 선수도 미리 생각해 두죠.',
      scorer: '다음 공격에서도 찾아보죠.|침투할 공간을 열어 줄까요?|견제가 붙으면 옆 공간을 노려요.|주변에 패스를 받을 동료를 붙여 봐요.|공을 더 보내 보는 건 어때요?|수비를 끌어내는 움직임도 기대돼요.',
      duel: '불필요한 신경전은 피하죠.|경합 뒤에 흐르는 공을 챙겨요.|첫 압박에 흔들리지 말아요.|태클보다 자리를 먼저 잡아요.|초조해지면 가까운 동료부터 찾아요.|위험한 자리에서 파울은 피하죠.'
    };
    var fact = {
      posU:'점유율은 우리가 높아요.|공을 가진 시간은 우리가 더 길어요.|상대보다 공을 더 오래 쥐고 있네요.|점유율 차이가 우리 쪽으로 벌어져 있어요.|점유율에서 우리 우세가 뚜렷해요.|공을 오래 소유한 건 우리 쪽이에요.',
      posT:'공을 더 오래 쥔 쪽은 상대예요.|점유율은 상대가 높아요.|점유율 차이가 상대 쪽으로 꽤 나네요.|공을 가진 시간은 우리가 짧아요.|상대가 공을 더 오래 소유하고 있어요.|상대의 점유율 우세가 뚜렷해요.',
      sterileU:'점유율은 앞서도 슈팅은 적어요.|공을 더 오래 쥐고도 덜 쐈어요.|우리가 더 오래 갖고 상대가 더 많이 쐈네요.|점유율 우세가 슈팅 수로 이어지진 않네요.|공은 우리 쪽인데 슈팅은 상대가 많아요.|점유율은 우리 우세, 슈팅 수는 열세예요.',
      sterileT:'공을 덜 쥐고도 더 많이 쐈어요.|점유율에서 밀려도 슈팅은 우리가 많아요.|상대가 더 오래 갖고 우리가 더 많이 쐈네요.|점유율과 슈팅 수가 반대예요. 슈팅은 우리 우세예요.|공은 상대 쪽인데 슈팅 수는 우리가 앞서요.|점유율은 열세, 슈팅 수는 우리 우세예요.',
      shotU:'슈팅 수는 우리가 앞서요.|우리가 더 많이 두드렸어요.|우리가 슈팅 횟수에서 차이를 내고 있네요.|슛을 더 많이 한 쪽은 우리예요.|우리 쪽 슈팅이 눈에 띄게 많아요.|슈팅 시도는 상대보다 많아요.',
      shotT:'상대가 더 많이 쐈어요.|슈팅 수는 상대가 앞서네요.|우리보다 상대 슈팅이 더 많아요.|슈팅 횟수에서 우리가 밀려요.|상대의 슈팅 시도가 눈에 띄게 많아요.|더 많이 두드린 쪽은 상대예요.',
      xgU:'누적 xG는 우리가 앞서요.|기대 득점이 상대보다 높아요.|xG 격차가 우리 쪽으로 꽤 나요.|기대 득점에서 우리가 우세해요.|지금까지 쌓은 xG는 우리 쪽이 더 커요.|기대 득점을 비교하면 우리가 위예요.',
      xgT:'누적 xG는 상대가 앞서요.|상대의 기대 득점이 더 높아요.|xG에서 상대 쪽으로 차이가 나요.|기대 득점에서 우리가 밀려요.|지금까지 쌓은 xG는 상대 쪽이 더 커요.|기대 득점을 비교하면 상대가 위예요.',
      first:'시즌 첫 골이에요!|이번 시즌 득점 신고를 했네요!|올 시즌 첫 득점이 나왔어요.|이번 시즌 첫 골을 넣었어요.|드디어 시즌 첫 골이네요!|오늘 시즌 첫 득점을 기록했어요.',
      multi:'오늘 멀티골이에요!|오늘만 벌써 멀티골이네요.|오늘 여러 번 골망을 흔들었어요!|오늘 혼자 두 골 이상 넣었어요.|오늘 골을 몰아넣고 있네요.|오늘 골문을 거듭 열었어요.',
      risk:'경고가 있어요.|경고를 안고 뛰고 있네요.|카드가 하나 있어요.|이미 옐로카드를 받았어요.|경고 부담이 있네요.|다음 경고면 퇴장이에요.',
      return:'부상에서 돌아왔어요.|부상 복귀 직후예요.|부상에서 돌아온 지 얼마 안 됐죠.|긴 부상 끝에 다시 뛰고 있어요.|부상으로 오래 쉬고 왔어요.|최근 부상을 털고 복귀했어요.',
      top:'선두 경쟁 중이에요.|선두 다툼이 팽팽하네요.|선두권 승점 차가 작아요.|선두 경쟁이 치열한 시기예요.|선두와 2위가 접전이에요.|선두 다툼에서 중요한 경기예요.',
      up:'승격 경쟁 중이에요.|승격권 경계가 팽팽해요.|승격을 두고 접전이네요.|승격 경쟁에서 중요한 경기예요.|승격권 안팎의 승점 차가 작아요.|승격을 다투는 팀들이 가까이 있어요.',
      down:'잔류 경쟁 중이에요.|강등권 경계가 팽팽해요.|잔류를 두고 접전이네요.|잔류 경쟁에서 중요한 경기예요.|강등권 안팎의 승점 차가 작아요.|잔류를 다투는 팀들이 가까이 있어요.',
      derby:'더비, 지금 #|오늘은 더비예요. 현재 #|더비에서 #|더비 초반을 지나며 #|오늘 더비는 지금 #|이번 더비에선 #',
      rival:'라이벌전, 지금 #|라이벌과 맞붙은 오늘은 #|라이벌전에서 #|라이벌을 상대로 #|오늘 라이벌전은 지금 #|이번 라이벌전에선 #',
      firstEnd:'전반 막바지, 지금 #|전반 끝을 앞두고 #|전반이 얼마 안 남았어요. 지금 #|하프타임을 앞두고 #|전반 막판에 #|전반 마무리에 들어선 지금은 #',
      restart:'후반 초반, 지금 #|후반 들어 #|후반을 시작한 지금은 #|하프타임을 지나 #|후반이 막 시작됐어요. 현재 #|후반 초반에는 #',
      late:'경기 막판, 지금 #|막판에 #|경기 막바지에 #|막판으로 접어든 지금은 #|후반 끝을 앞두고 #|후반 막판에 #',
      added:'후반 추가시간, 지금 #|정규 시간을 지나 #|후반 추가시간에 #|후반 추가시간에도 #|후반 추가시간에 접어든 지금은 #|이제 후반 추가시간이에요. 현재 #',
      addedFirst:'전반 추가시간, 지금 #|전반 45분을 지나 #|전반 추가시간에 #|전반 추가시간에도 #|전반 추가시간에 접어든 지금은 #|이제 전반 추가시간이에요. 현재 #'
    };
    Object.keys(play).forEach(function (k) { play[k] = play[k].split('|'); });
    Object.keys(fact).forEach(function (k) { fact[k] = fact[k].split('|'); });
    function fresh(cur, key, seed) {
      var a = play[key];
      for (var i = 0; i < a.length; i++) {
        var v = a[(seed+i) % a.length];
        if (!cur || !cur.t2Seen || !cur.t2Seen.has(v.replace(/[^\p{L}\p{N}]+/gu,''))) return v;
      }
      return '';
    }
    // Only a winning full-length tip. Keep its existing next-step chip and instructions.
    var KOH = '안방에서 먼저 흐름을 잡아 보죠.|홈에서는 첫 공격부터 과감하게 가요.|첫 패스가 어디로 갈지 볼게요.|오늘은 우리가 경기 속도를 정해 봐요.|킥오프네요, 첫 경합부터 집중해요.|우리 쪽에서 먼저 기회를 만들면 좋겠어요.',
      KOA = '원정 첫 고비부터 잘 넘겨 봐요.|첫 압박을 어떻게 풀지 볼게요.|원정에선 쉬운 패스부터 시작하죠.|먼저 빈틈을 보이지 말아요.|상대가 나오면 뒤를 노려 봐요.|초반에 공을 잡아 둘 선수가 중요해요.';
    var margin = {
      protect:'지금은 한 골 앞서 있어요.|동점까지 한 골밖에 안 남았어요.|한 골 리드라 아직 안심하긴 일러요.|우리가 앞서지만 한 골 차예요.|한 골 차를 지켜야 해요.|한 번만 놓쳐도 동점이에요.',
      chase:'한 골만 더 넣으면 따라잡아요.|지금은 한 골 밀려요.|한 골 차라 기회는 있어요.|한 번만 더 뚫으면 동점이에요.|상대가 한 골 앞서 있어요.|아직 한 골 차예요.',
      hold:'지금은 #골 뒤져요.|격차가 #골이에요.|상대가 #골 앞서네요.|동점까지 #골 남았어요.|우리가 #골 밀려요.|따라잡으려면 #골이 필요해요.',
      push:'동점이지만 xG는 앞서네요.|점수는 같은데 기대 득점은 우리가 높아요.|동점인데 xG는 우리 쪽이 높네요.|스코어는 나란해도 xG에선 앞서요.|기대 득점은 우리가 앞서고 점수는 같아요.|xG는 앞서도 아직 균형을 깨지 못했어요.',
      calm:'지금은 #골 앞서요.|우리 쪽으로 #골 기울었어요.|#골 차 리드예요.|우리가 #골 앞선 상황이에요.|상대보다 #골 더 넣었어요.|지금 격차는 우리 쪽으로 #골이에요.'
    };
    Object.keys(margin).forEach(function(k){ margin[k] = margin[k].split('|'); });
    // co-pool-v1: whole-sentence lists of one meaning, so the 비서's career memory (app.js coVarySn) can pick the wording said longest ago.
    // 'more' = further wordings of the same meaning, used only through that memory (the six of each list above stay as they were).
    var more = {
      find: ['한 박자 빠른 패스로 수비를 흔들어 봐요.', '풀백을 더 높이 올려 보는 건 어때요?', '중거리 슈팅도 한 번 노려 보죠.', '수비 뒤로 넘기는 패스를 섞어 봐요.', '측면에서 일대일을 걸어 보죠.', '공격수가 내려와서 받아 주면 좋겠어요.',
        '세트피스 기회를 잘 살려 봐요.', '뒤에서 뛰어드는 선수를 써 보죠.', '템포를 한 번 올려 볼까요?', '컷백을 노려 보는 건 어때요?', '좌우를 크게 흔들어서 틈을 만들어요.', '수비가 모이면 반대쪽이 비어요.',
        '원투 패스로 한 명씩 벗겨 내 보죠.', '공격수 발밑보다 뒤 공간으로 넣어 봐요.', '미드필더가 한 칸 더 올라가 주면 좋겠어요.', '수비를 옆으로 벌린 뒤 가운데를 노려요.',
        '한 명이 끌어 주고 그 뒤로 뛰어 봐요.', '박스 근처에서 과감하게 돌아서 보죠.', '낮고 빠른 크로스를 시도해 봐요.', '수비가 물러서면 앞에서 때려 봐요.',
        // Goals, replies and level-score tips can all draw from this list in one match.
        '가까운 동료에게 내주고 바로 침투해 봐요.', '윙어가 안으로 들어오면 바깥쪽을 써 보죠.', '골대 먼 쪽에 한 명 더 보내 볼까요?', '측면에 둘이 붙어서 수비 한 명을 넘겨 봐요.',
        '상대 미드필더 등 뒤에서 받아 보죠.', '공을 받기 전에 다음 패스 길부터 봐요.', '한쪽으로 수비를 끌어낸 뒤 길게 바꿔 봐요.', '크로스할 땐 앞뒤로 나눠 들어가요.',
        '첫 슈팅이 막히면 흘러나오는 공을 노려요.', '박스 모서리에서 안으로 찔러 볼까요?', '앞선에서 서로 자리를 바꿔 봐요.', '등지고 받으면 뒤에 오는 동료에게 내줘요.',
        '상대 센터백과 풀백 사이를 파고들어요.', '수비가 내려서면 박스 앞에서 패스를 한 번 더 해 봐요.', '공을 몰고 나가면서 수비를 한 명 끌어내 봐요.', '골키퍼 앞을 가로지르는 패스도 노려 보죠.'],
      scorer: ['앞으로 뛰어들 때 공을 넣어 보죠.', '한 번 더 슛할 수 있게 밀어 줘요.', '몸을 돌릴 자리를 만들어 볼까요?', '수비가 따라붙으면 동료에게 내줘도 돼요.', '박스 안에서 한 번 더 찾아보죠.', '다음엔 어떤 길로 파고드는지 볼게요.'],
      keep: ['무리한 돌파보다 안전한 패스를 골라요.', '공을 뺏기지 않는 게 먼저예요.', '뒤에서 천천히 풀어 나가죠.', '서두르지 말고 한 번 더 돌려요.'],
      cover: ['공 쪽으로 간격을 좁혀요.', '크로스가 올라오기 전에 막아 보죠.', '박스 안 마크부터 확인해요.', '흘러나온 공은 우리가 먼저 잡아요.'],
      urgent: ['망설이지 말고 슈팅으로 끝내요.', '크로스를 더 자주 올려 보죠.', '공격수 곁에 한 명 더 붙여 봐요.', '세트피스 하나도 아껴 써요.'],
      break: ['뺏은 뒤 첫 패스를 앞으로 보내요.', '역습에 나갈 선수를 미리 정해 둬요.', '내려서 버티다 한 번에 나가죠.', '빠른 선수 쪽으로 길게 보내 봐요.'],
      protect: ['한 골 리드, 아직 끝난 게 아니에요.', '점수는 우리가 한 골 위예요.', '한 골 차라 방심은 금물이에요.', '리드는 아직 한 골이에요.', '한 골 차, 끝까지 집중해요.', '아슬아슬한 한 골 리드예요.'],
      chase: ['동점까지 딱 한 골이에요.', '한 골이면 원점이에요.', '격차는 한 골뿐이에요.', '한 골만 따라가면 돼요.', '아직 한 골 승부예요.', '상대 리드는 한 골이에요.', '한 번의 기회면 동점이에요.',
        '따라잡으려면 한 골이 필요해요.', '상대가 우리보다 한 골 더 넣었어요.', '한 골만 넣으면 다시 나란해져요.'],
      push: ['기대 득점은 우리 쪽인데 아직 동점이에요.', '점수는 같지만 xG는 우리가 더 쌓았어요.', '기회는 우리가 더 좋았는데 동점이네요.', 'xG는 우리가 위인데 점수는 동점이에요.', '기대 득점만 보면 우리가 앞서야 해요.', '동점이어도 만든 기회는 우리가 많아요.',
        '득점은 같아도 기대 득점은 우리가 앞서요.', '아직 동점인데 xG는 우리 쪽이 더 커요.', '지금은 동점이지만 xG 차이는 우리에게 유리해요.'],
      koH: ['안방 팬들 앞에서 좋은 출발을 해 봐요.', '홈이니까 초반부터 밀어붙여 보죠.', '시작 휘슬과 함께 우리 리듬을 찾아요.',
        '첫 공격부터 넓게 써 봐요.', '안방에서 첫 슈팅을 가져가 보죠.', '첫 경합 뒤에 공을 누가 잡는지 볼게요.', '홈 팬들 앞에서 첫 기회를 잘 살려 봐요.', '상대가 공을 잡으면 어디서부터 압박할지 볼게요.', '처음부터 수비 간격을 맞춰 가요.', '가까운 동료와 공을 주고받으며 몸을 풀어요.'],
      koA: ['원정이니 초반엔 침착하게 가요.', '낯선 경기장이라도 우리 축구를 해요.', '초반 분위기에 휩쓸리지 말아요.',
        '원정인 만큼 첫 패스는 안전하게 가요.', '상대가 어떻게 나오는지 먼저 볼게요.', '공을 뺏기면 바로 자리를 잡아요.', '먼저 공을 잡고 한숨 돌려요.', '상대의 첫 공격부터 차분하게 막아요.', '첫 경합부터 밀리지 말아요.', '원정에서도 첫 기회는 우리가 잡아 보죠.']
    };
    var ko = { koH: KOH.split('|'), koA: KOA.split('|') };
    T.pools = [play, margin, fact, ko].reduce(function (o, g) { return o.concat(Object.keys(g).map(function (k) { return g[k].concat(more[k] || []); })); }, []).filter(function (l) { return !/#$/.test(l[0]); });
    T.guide = function (id,x,cur,m,h,seed) {
      var diff = x.us - x.ts;
      var k = id === 'lead60' || id === 'protect' ? 'protect' : /^chase(?:0|75|2)?$/.test(id) ? 'chase' :
        id === 'hold' || id === 'calm' ? id : /^push(?:85)?$/.test(id) ? 'push' : '';
      if (!k || (k === 'protect' && diff !== 1) || (k === 'chase' && diff !== -1) ||
          (k === 'hold' && diff > -2) || (k === 'calm' && diff < 2) || (k === 'push' && diff)) return '';
      var f = T.flow(m,h);
      var approach = k === 'hold' ? 'break' : k === 'protect' ? (/^(xgT|shotT)$/.test(f) ? 'cover' : 'keep') :
        k === 'calm' ? 'keep' : id === 'chase2' || id === 'chase75' || id === 'push85' ? 'urgent' : 'find';
      var advice = fresh(cur, approach, seed);
      if (!advice) return '';
      return T.pick(margin[k],seed).replace('#',Math.abs(diff)) + ' ' + advice;
    };
    T.coOpening = function (home, seed) {
      return T.pick(home ? KOH : KOA, seed);
    };
    T.coLine = function (k, x, seed, brief, line, cur) {
      var lead = x.us - x.ts, late = x.min >= 80;
      if (k === 'press') {
        if (x.since == null || x.u == null || x.v == null) return line;
      }
      if (!line || brief || /^var/.test(k) || (k !== 'press' && k !== 'ontop' && x.du + x.dt !== 1)) return line;
      var playKey = k === 'press' ? (lead < 0 ? 'break' : 'cover') :
        lead > 1 ? (x.min < 55 ? 'cover' : 'rest') : lead > 0 ? (late ? 'keep' : 'cover') : lead < 0 && late ? 'urgent' : 'find';
      return (line + ' ' + fresh(cur, playKey, Math.floor(seed / 3) + x.min)).trim();
    };
    T.coRead = function (d, m, mh, cur, min, us, ts, seed, noSub) {
      var used = cur.t3Used || {}, lead = us - ts, second = /second|2nd|2h|후반/i.test(m.period),
        first = /first|1st|1h|전반/i.test(m.period), et = /extra|연장/i.test(m.period), kind, name, key, cid;
      var phase = et ? '' : T.added(m) ? (min < 60 ? 'addedFirst' : 'added') : first && min >= 40 ? 'firstEnd' :
        second && min <= 52 && min >= 46 ? 'restart' : second && min >= 80 ? 'late' : '';
      if (phase && !used[phase]) kind = phase;
      if (!kind && !noSub && !used.risk && (name = T.player(d,m,mh,'risk'))) { kind = 'risk'; key = 'card'; cid = 'fouls'; }
      if (!kind && !noSub && !used.return && (name = T.player(d,m,mh,'return'))) { kind = 'return'; key = 'back'; }
      if (!kind && !used.multi && (name = T.player(d,m,mh,'multi'))) { kind = 'multi'; key = 'scorer'; }
      if (!kind && !used.first && (name = T.player(d,m,mh,'first'))) { kind = 'first'; key = 'scorer'; }
      if (!kind && min <= 30 && !(cur.chatSaid && cur.chatSaid.derby) && !used.derby && !used.rival && T.derby(d,m,mh)) {
        kind = T.local(d,m,mh) ? 'derby' : 'rival'; key = 'duel';
      }
      if (!kind && min >= 20) {
        var race = T.race(d,m,mh);
        if (race && !used[race]) kind = race;
      }
      if (!kind) {
        kind = T.flow(m,mh);
        if (!kind || used[kind]) return;
        cid = /^(pos|sterile)/.test(kind) ? 'poss' : 'xg';
        if (kind === 'shotT' || kind === 'xgT') key = lead < 0 ? 'break' : 'cover';
        if (kind === 'posT' || kind === 'sterileT') key = 'break';
      }
      if (!fact[kind]) return;
      var gap = lead ? (Math.abs(lead) === 1 ? '한' : Math.abs(lead) === 2 ? '두' : Math.abs(lead)) +
        (Math.abs(lead) <= 2 ? ' 골 ' : '골 ') + (lead > 0 ? '앞서 있어요.' : '뒤져 있어요.') : '동점이에요.';
      var push = phase === 'added' || phase === 'late';
      if (!key) key = lead > 0 ? (push || phase === 'firstEnd' || phase === 'addedFirst' ? 'keep' : 'cover') : lead < 0 && push ? 'urgent' : 'find';
      var head = T.pick(fact[kind], seed).replace('#', gap);
      if (name) head = Y.esc(name) + ', ' + head;
      var advice = fresh(cur, key, Math.floor(seed / 6) + min) ||
        fresh(cur, lead > 0 ? (key === 'keep' ? 'cover' : 'keep') : 'break', seed);
      if (!advice) return;
      return { k:'touch', cls:'chat', t3:kind, cid:cid, title:name ? '선수 체크' : '경기 흐름',
        text:head + ' ' + advice, short:head };
    };
  })();
Y.mods.talk3 = T;
})(window.YG);
