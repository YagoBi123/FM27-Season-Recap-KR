/* talk2 · 비서. Read only the released, team-relative view prepared by coachMatchTick. */
(function (Y) {
  'use strict';
  var lines = {
    first: ['우리가 먼저 넣었어요!', '첫 골은 우리 몫이네요.', '먼저 한 골 넣었네요!'],
    down: ['상대가 먼저 골을 넣었어요.', '선제골을 내줬네요.', '상대가 먼저 넣었네요.'],
    level: ['따라잡았어요!', '다시 동점이에요.', '이번 골로 균형을 맞췄네요.'],
    levelLate: ['막판에 따라잡았어요!', '막판에 기어코 동점을 만들었네요.', '막판에 동점골이 터졌네요!'],
    caught: ['방금 실점으로 다시 동점이에요.', '동점골을 내줬네요.', '상대가 따라잡았어요.'],
    back: ['경기를 뒤집었네요!', '동점에 이어 역전까지 해냈네요.', '우리가 역전했어요!'],
    lost: ['앞서던 경기가 뒤집혔어요.', '동점을 내준 뒤 역전까지 허용했네요.', '역전골을 내줬어요.'],
    ahead: ['우리가 한 골 앞서요.', '이 골로 리드를 잡았네요.', '이제 우리가 앞서요!'],
    trail: ['이번 실점으로 우리가 뒤져요.', '상대가 한 골 앞서네요.', '상대가 균형을 깼어요.'],
    extra: ['점수 차를 더 벌렸어요.', '한 골 더 달아났어요.', '앞선 상황에서 또 득점했어요!'],
    wider: ['상대가 격차를 더 벌렸어요.', '추가 실점으로 점수 차가 커졌네요.', '또 실점하면서 더 벌어졌어요.'],
    close: ['아직 뒤지지만 격차를 좁혔어요.', '한 골 따라갔어요!', '한 골 만회했어요.'],
    narrow: ['실점했지만 여전히 우리가 앞서요.', '그래도 아직 우리가 앞서요.', '한 골 내줬지만 여전히 앞서요.'],
    varus: ['방금 우리 골이 취소됐어요.', '아쉽지만 우리 골이 취소됐어요.', '우리 골이 취소돼서 이전 점수로 돌아갔어요.'],
    varthem: ['상대 골이 취소됐네요.', '방금 상대 골이 취소됐어요.', '상대 골 취소로 점수가 돌아왔어요.'],
    jump: ['지금 점수부터 볼게요.', '점수가 바뀌었네요.'],
    press: ['최근엔 상대의 기대 득점이 더 늘었어요.', '최근엔 상대의 기대 득점이 더 많이 늘었네요.', '지금은 상대가 더 위협적이에요.'],
    pressLead: ['앞서 있지만 최근 기회는 상대 쪽이 더 좋아요.', '앞서고 있지만 최근 기대 득점은 상대가 더 늘었어요.'],
    pressDown: ['따라가야 하는데 상대가 더 좋은 기회를 잡고 있어요.', '우리가 뒤진 상황에서 상대의 기대 득점이 더 늘었어요.'],
    evenX: ['동점이지만 기대 득점은 우리가 높아요.', '동점이지만 기대 득점은 우리가 앞서요.', '지금 동점이죠. 기대 득점은 우리가 더 높아요.'],
    downX: ['기대 득점은 앞서는데 실제 득점은 뒤져요.', '뒤지고 있어도 기대 득점에선 우리가 앞서네요.', '점수와 달리 누적 기대 득점은 우리 쪽이 높아요.']
  };
  var endgame = {
    lead60: ['한 골 앞선 채 후반을 보내고 있어요.', '지금 한 골 앞서 있어요.', '한 골 앞서도 아직 안심하긴 일러요.'],
    protect: ['한 골 차예요. 동점골을 조심해야겠어요.', '한 골 차 리드라 마음을 놓긴 이르네요.', '한 골만 내줘도 동점이에요.'],
    calm: ['앞서고 있어요. 끝까지 집중하죠.', '점수 차에 조금은 여유가 생겼네요.'],
    chase0: ['후반인데 한 골 뒤져 있어요.', '동점까지 한 골 남았네요.'],
    chase: ['아직 한 골만 넣으면 따라잡아요.', '한 골 차라 다음 기회가 더 기다려지네요.'],
    chase75: ['막판인데 아직 한 골 뒤져요.', '한 골 뒤진 채 막판으로 접어들었어요.'],
    chase2: ['한 골이면 동점이라 아직 눈을 못 떼겠네요.', '한 골 뒤져 있어요. 아직 따라잡을 수 있어요.'],
    hold: ['우선 한 골부터 따라가야겠어요.', '한 골로는 아직 동점이 안 돼요.'],
    push: ['동점인데 기대 득점은 우리가 더 높아요.', '동점이지만 기대 득점은 앞서요.'],
    push85: ['동점이라 양쪽 모두 다음 골이 간절하겠네요.', '막판에 한 골이 더 나올까요?']
  };
  function tip(id, x, seed, brief) {
    var pool = endgame[id];
    if (!Array.isArray(pool) || !x.min) return '';
    var detail = x.min + '분, ' + x.us + '-' + x.ts;
    if (brief) return detail + '.';
    var text = pool[seed % pool.length];
    return text.slice(0, -1) + ' (' + detail + ').';
  }
  function validXg(v) { return (typeof v === 'number' || typeof v === 'string' && v.trim() !== '') && Number.isFinite(+v) && +v >= 0; }
  function line(k, x, seed, brief) {
    var u = x.us, t = x.ts, diff = u - t, key, detail;
    if (!Number.isInteger(u) || !Number.isInteger(t) || u < 0 || t < 0) return '점수는 다시 확인할게요.';
    if (k === 'press') {
      if (!validXg(x.since) || !validXg(x.u) || !validXg(x.v) || +x.v <= +x.u) return '최근 흐름은 조금 더 지켜볼게요.';
      key = diff > 0 ? 'pressLead' : diff < 0 ? 'pressDown' : 'press';
      detail = x.since + '분 이후 xG +' + x.u + ' 대 +' + x.v;
    } else if (k === 'ontop') {
      if (!validXg(x.a) || !validXg(x.b) || +x.a <= +x.b || diff > 0) return '기대 득점은 두 팀 기록이 다 들어오면 비교할게요.';
      key = diff < 0 ? 'downX' : 'evenX';
      detail = '누적 xG ' + x.a + ' 대 ' + x.b;
    } else {
      detail = u + '-' + t;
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
    return t2.slice(0, -1) + ' (' + detail + ')' + t2.slice(-1);
  }
  Y.mods.talk2co = { line: line, tip: tip, asides: [
    '공이 없는 쪽 움직임에도 눈이 가네요.', '다음에 먼저 기회를 잡는 쪽이 궁금해요.',
    '어디서 기회가 날지 같이 봐요.', '기록보다 경기에 눈이 가네요.',
    '이 경기에서 어떤 장면이 가장 오래 남을까요?', '다음 슈팅은 어디서 나올까요?'
  ] };
})(window.YG);
