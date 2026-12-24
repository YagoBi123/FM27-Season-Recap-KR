/* talk2 · 비서. Read only the released, team-relative view prepared by coachMatchTick. */
(function (Y) {
  'use strict';
  var lines = {
    first: ['선제골이에요, 우리가 먼저 앞서가요.', '첫 골은 우리 몫이네요.', '우리가 먼저 균형을 깼어요.', '우리가 먼저 골문을 열었어요.', '기다리던 첫 골이 나왔어요!', '먼저 웃은 쪽은 우리예요.'],
    down: ['상대가 먼저 골을 넣었어요.', '선제골을 내줬네요.', '먼저 앞서가는 쪽은 상대예요.', '첫 골은 상대에게 내줬어요.', '상대가 먼저 균형을 깼네요.', '우리가 먼저 실점했어요.'],
    level: ['따라붙었어요, 다시 동점이에요!', '뒤지던 경기를 원점으로 돌렸어요.', '이번 골로 균형을 맞췄네요.', '동점골이에요, 다시 시작이에요!', '점수를 다시 같게 만들었어요.', '끌려가던 경기를 붙잡았어요.'],
    levelLate: ['이 시간에 따라잡았어요, 동점입니다!', '막판에 기어코 동점을 만들었네요.', '끝이 가까워질 때 동점골이 나왔어요.'],
    caught: ['방금 실점으로 다시 동점이에요.', '리드를 내줬네요, 점수가 같아졌어요.', '상대가 따라붙으면서 균형을 이뤘어요.', '따라잡혔네요, 다시 동점이에요.', '앞서던 점수가 원점으로 돌아갔어요.', '동점골을 내줬어요.'],
    back: ['뒤지던 우리가 이제 앞서가요!', '동점에 이어 역전까지 해냈네요.', '이번엔 우리가 앞서네요, 역전골이에요!', '경기를 뒤집었어요!', '역전이에요, 이제 우리가 리드해요!'],
    lost: ['앞서던 경기가 뒤집혔어요.', '동점을 내준 뒤 역전까지 허용했네요.', '이제는 우리가 쫓는 입장이에요.', '역전을 허용했어요.', '리드가 상대에게 넘어갔네요.'],
    ahead: ['균형을 깨고 우리가 앞서가요.', '이 골로 리드를 잡았네요.', '동점에서 앞서가는 골이에요!', '이제 우리가 앞서요!', '팽팽하던 균형을 우리가 깼어요.', '앞서가는 골이 터졌어요!'],
    trail: ['이번 실점으로 우리가 뒤져요.', '팽팽하던 점수가 상대 쪽으로 기울었네요.', '상대가 균형을 깼어요.', '동점에서 한 골을 내줬어요.', '이번엔 상대가 앞서가네요.', '균형이 상대 쪽으로 깨졌어요.'],
    extra: ['리드를 더 벌렸어요.', '추가 골로 조금 더 여유가 생겼네요.', '앞선 상황에서 또 득점했어요!', '한 골 더 달아났어요!', '점수 차를 더 벌렸네요.'],
    wider: ['상대가 격차를 더 벌렸어요.', '추가 실점으로 점수 차가 커졌네요.', '추격하던 중에 또 골을 내줬어요.', '또 실점했어요, 격차가 벌어졌네요.', '점수 차가 더 멀어졌어요.'],
    close: ['아직 뒤지지만 격차를 좁혔어요.', '만회골이에요, 점수 차가 줄었네요.', '따라가는 골이 나왔어요.', '한 골 따라붙었어요.', '추격골이에요, 아직 포기하긴 일러요.'],
    narrow: ['실점했지만 여전히 우리가 앞서요.', '상대가 따라왔네요, 리드는 남아 있어요.', '점수 차가 줄었지만 아직 우리 쪽이에요.', '한 골 내줬지만 리드는 지켰어요.', '격차가 좁혀졌어요, 그래도 앞서요.'],
    varus: ['방금 우리 골이 취소됐어요.', '아쉽네요, 우리 득점은 인정되지 않았어요.', '우리 골이 빠지면서 점수가 돌아왔어요.'],
    varthem: ['상대 골이 취소됐네요.', '방금 실점은 인정되지 않았어요.', '상대 득점이 취소돼 이전 점수로 돌아왔어요.'],
    jump: ['현재 확인되는 점수예요.', '점수가 바뀌었네요.'],
    press: ['상대 쪽으로 기회가 기울었어요.', '최근엔 상대의 기대 득점이 더 많이 늘었네요.', '지금은 상대가 더 위협적이에요.'],
    pressLead: ['앞서 있지만 최근 기회는 상대 쪽이 더 좋아요.', '우리가 앞서는데도 상대의 기대 득점이 더 빠르게 늘었네요.'],
    pressDown: ['추격 중인데 최근엔 상대 기회가 더 위협적이네요.', '우리가 뒤진 상황에서 상대의 기대 득점이 더 늘었어요.'],
    evenX: ['동점이지만 기대 득점은 우리가 높아요.', '점수는 같아도 슈팅으로 쌓은 기대 득점은 우리가 앞서네요.', '스코어는 팽팽한데 기대 득점 차이는 꽤 커요.'],
    downX: ['기대 득점은 우리가 높은데 스코어는 반대예요.', '뒤지고 있어도 기대 득점에선 우리가 앞서네요.', '점수와 달리 누적 기대 득점은 우리 쪽이 높아요.']
  };
  var endgame = {
    lead60: ['한 골 앞선 채 후반을 보내고 있어요.', '지금은 우리 쪽으로 한 골 기울어 있어요.', '아직 한 골 차라 동점 가능성은 열려 있어요.'],
    protect: ['한 골 앞서 있어요, 다음 득점이 무척 중요하겠네요.', '한 골 차 리드라 마음을 놓긴 이르네요.', '우리가 앞서지만 동점까지는 한 골 차예요.'],
    calm: ['앞서 있어도 아직 경기는 진행 중이에요.', '점수 차에 조금은 여유가 생겼네요.'],
    chase0: ['한 골 뒤진 채 후반을 치르고 있어요.', '동점까지 한 골 남았네요.'],
    chase: ['여전히 동점까지 한 골 차예요.', '한 골 차라 다음 기회가 더 기다려지네요.'],
    chase75: ['시간이 흐를수록 이 한 골이 더 아쉽네요.', '한 골 뒤진 채 막판으로 접어들었어요.'],
    chase2: ['한 골이면 동점이라 아직 눈을 못 떼겠네요.', '한 골 차라 더 아슬아슬하네요, 아직 우리가 뒤져요.'],
    hold: ['점수 차부터 좁힐 만회골이 기다려지네요.', '한 골을 만회해도 아직 상대가 앞서는 상황이에요.'],
    push: ['동점인데 기대 득점은 우리가 더 높아요.', '골 수는 같아도 기대 득점은 우리 쪽이 앞서네요.'],
    push85: ['동점이라 양쪽 모두 다음 골이 간절하겠네요.', '지금 한 골이면 균형이 깨질 만큼 팽팽해요.']
  };
  function tip(id, x, seed, brief) {
    var pool = endgame[id];
    if (!Array.isArray(pool) || !x.min) return '';
    var detail = x.min + '분, ' + (x.mh === false ? x.ts + '-' + x.us : x.us + '-' + x.ts);   // co-score-v1 (PC 12-22 away 0-1 said '(1-0)'): home first, like the scoreboard
    if (brief) return detail + '.';
    var text = pool[seed % pool.length];
    return text;   // co-say-v1: the minute and the score are on the strip and the scoreboard
  }
  function line(k, x, seed, brief) {
    var u = x.us, t = x.ts, diff = u - t, key, detail;
    if (!Number.isInteger(u) || !Number.isInteger(t) || u < 0 || t < 0) return '점수는 다시 확인할게요.';
    if (k === 'press') {
      if (!x.since || x.u == null || x.v == null) return '최근 기회는 상대 쪽이 더 위협적이네요.';
      key = diff > 0 ? 'pressLead' : diff < 0 ? 'pressDown' : 'press';
      detail = x.since + '분 이후 xG +' + x.u + ' 대 +' + x.v;
    } else if (k === 'ontop') {
      if (x.a == null || x.b == null) return '기대 득점은 우리가 더 높아요.';
      key = diff < 0 ? 'downX' : 'evenX';
      detail = '누적 xG ' + x.a + ' 대 ' + x.b;
    } else {
      detail = x.mh === false ? t + '-' + u : u + '-' + t;
      if (k === 'varus' || k === 'varthem') key = k;
      else if (x.du !== (k === 'conceded' ? 0 : 1) || x.dt !== (k === 'conceded' ? 1 : 0)) key = 'jump';
      else if (k === 'conceded') {
        key = diff === 0 ? 'caught' : diff > 0 ? 'narrow' : diff < -1 ? 'wider'
          : t === 1 ? 'down' : x.last > 0 ? 'lost' : 'trail';
      } else {
        key = diff === 0 ? (x.min >= 85 && x.min <= 90 ? 'levelLate' : 'level')
          : diff < 0 ? 'close' : diff > 1 ? 'extra' : u === 1 ? 'first' : x.last < 0 ? 'back' : 'ahead';
      }
    }
    var pool = lines[key], t2 = pool[seed % pool.length];
    if (x.big === 'derby') detail = '더비 ' + detail;
    if (x.big === 'final') detail = '결승 ' + detail;
    if (brief && (k === 'press' || k === 'ontop')) return detail + '.';
    return key === 'jump' ? t2.slice(0, -1) + ' (' + detail + ')' + t2.slice(-1) : t2;   // co-say-v1: only a corrected score is spelled out
  }
  Y.mods.talk2co = { line: line, tip: tip, pools: [lines, endgame].reduce(function (o, g) { return o.concat(Object.keys(g).map(function (k) { return g[k]; })); }, []), asides: [
    '공이 없는 쪽 움직임에도 눈이 가네요.', '다음에 먼저 기회를 잡는 쪽이 궁금해요.',
    '경기가 어디서 풀릴지 지켜보고 있어요.', '기록을 보다가도 자꾸 경기로 눈이 돌아가네요.',
    '이 경기에서 어떤 장면이 가장 오래 남을까요?', '다음 슈팅은 어디서 나올까요?'
  ] };
})(window.YG);
