'use strict';
// The 비서 line as FM draws it (voice-d-v1): pages, marked names and figures, kind, what to do, and the one picture beside the words.
// Runs the real producer of mod-infm.js for a tired man, a change, half-time figures, a share and the closing line.
// node dev/checks/cases/cap_say_test.js <live dir>
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const folder = process.argv[2] || 'ai/SeasonRecapAI/live';
(async () => {
  let now = 1800000000000, feed, on = ['cap'];
  const man = (name, id, more) => Object.assign({ name, id, rating: 0, cond: 0 }, more);
  const m = { home: 'North', away: 'South', date: '2027-10-20', live: true, time: '60:59', period: 'SecondHalf', playing: 'True', hs: 1, as: 0,
    hMen: [man('Jay Stansfield', '11', { cond: 64, rating: 6.9, no: 28 }), man('Tomoki Iwata', '12', { cond: 80, rating: 8.8, goals: 1 })], hBench: [man('Lyndon Dykes', '21')],
    aMen: [man('Karim Raghouber', '31', { rating: 6.1 })], aBench: [] };
  const d = { club: 'North', gameDate: m.date, liveMatch: { match: m, infm: true }, next: [{ date: '2027-10-24', opp: 'West' }], squad: [] };
  const id = [m.date, m.home, m.away].join('|'), posts = [], store = new Map();
  const Y = { mods: {}, state: {}, cleanName: s => s, lastName: s => s.split(' ').pop(), mcMinute: () => 61, spoilSc: () => ({ wait: false }), loadJson: k => k === 'yagobi.cofeed' ? feed : null,
    raceLive: () => null, cancelledGoal: () => false, ov3: { gsTrack: () => null, gxTrack: () => null, mcId: () => id, gsLive: () => null } };
  const ctx = { window: { YG: Y, addEventListener() {} }, TextEncoder, Date: class extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }, setInterval: () => 1, clearInterval() {},
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    fetch: async (url, o = {}) => { if (o.method === 'POST') posts.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ on: true, words: on }) }; } };
  vm.runInNewContext(fs.readFileSync(path.join(folder, 'mod-infm.js'), 'utf8'), ctx);
  const go = async (dt = 1000) => { now += dt; Y.mods.infm.tick(d); await new Promise(r => setImmediate(r)); };
  const say = async (text, more = {}) => { now += 16000; /* cap-read-v1: the line before has been read */ feed = { id, at: now, ev: { text, ...more } }; await go(0); await go(300); return (posts.at(-1).items.find(i => i.id === 'cap') || {}).say; };
  const words = s => s.p.map(p => p.map(r => r[0]).join(''));
  await go(0);

  let s = await say('Stansfield 체력이 64%까지 떨어졌어요.', { tipId: 'save:1' });
  assert.deepEqual(words(s), ['Stansfield 체력이 64%까지 떨어졌어요.']);
  assert.deepEqual(s.p[0].filter(r => r[1]).map(r => [...r]), [['Stansfield', 1], ['64%', 2]]);
  assert.equal(s.g, '체력'); assert.equal(s.z.t, 'man'); assert.equal(s.z.nm, 'Jay Stansfield'); assert.equal(s.z.no, 28); assert.deepEqual([...s.z.st[0]], ['64%', '체력']);

  s = await say('Stansfield가 지쳤어요. Dykes를 넣어 봐요.', { tipId: 'save:2' });
  assert.equal(s.z.t, 'swap'); assert.equal(s.z.a.cond, 64); assert.equal(s.z.b.nm, 'Lyndon Dykes');

  s = await say('패스가 잘 돌아. 성공률 88%.');
  assert.equal(s.z.t, 'ring'); assert.equal(s.z.v, 88);
  s = await say('조금만 더 버티면 돼요.');
  assert.equal(s.z, undefined, 'no figure, no picture');
  s = await say('상대가 왼쪽으로 계속 들어와요. 그쪽 수비를 한 명 더 붙이고 라인을 조금 내려 봐요. 그다음에 빠르게 역습을 나가면 기회가 와요.');
  assert.ok(s.p.length > 1 && s.p.length <= 3 && words(s).every(w => w.length <= 60), 'a long line turns pages');

  // cap-stop-v1: a picture that was the only end of a sentence leaves a full stop; one after a full stop, or at the very end, leaves nothing
  s = await say('내가 끝까지 응원할게 📣 반대편으로 한 번 돌려 보자.');
  assert.equal(words(s).join(' '), '내가 끝까지 응원할게. 반대편으로 한 번 돌려 보자.');
  s = await say('좋아요! 🎉 이대로 가요 💪');
  assert.equal(words(s).join(' ').replace(/\s+/g, ' ').trim(), '좋아요! 이대로 가요');
  s = await say('한 골 따라가면 그때 ⚡ 따라갈 때로 가요.');
  assert.equal(words(s).join(' ').replace(/\s+/g, ' '), '한 골 따라가면 그때 따라갈 때로 가요.', 'a sentence that goes on gets no full stop');

  // cap-look-stay-v1 (jacob 12-26 15:33 KST): this line came out in the older look; every word of it has to reach FM in pieces
  const long = '후반 계획: 두 골 이상 차이야. 플레이 성향은 그대로 두고 골 차부터 지켜. 일찍 올리면 뒷공간이 열려 더 먹어 (막판 운영표). 한 골 따라가면 그때 한 단계 올려 (FM: 전술 › 플레이 성향).';
  s = await say(long, { k: 'half' });
  assert.equal(words(s).join(' '), long); assert.ok(JSON.stringify(s).length < 8192);

  m.period = 'Half Time'; m.time = '45:00'; now += 30000;
  s = await say('앞선 채 전반을 마쳤어요.<span class="ht-st"><span class="ht-k"><i>xG</i> <b>0.81</b><u>:</u><b>0.89</b></span></span>', { k: 'half' });
  assert.ok(s, 'the half-time words reach FM'); assert.equal(s.mn, '전반 끝'); assert.equal(s.g, '하프타임'); assert.deepEqual([...s.z.c[0]], ['기대 득점', '0.81', '0.89', 48]);

  // void-replay-v1 (PC 12-28): FM shows the goal that did not count once more; the line about it stays until the replay is over, any other line keeps quiet as before
  m.period = 'SecondHalf'; m.time = '61:00'; now += 60000; await go(0);
  const capNow = () => (posts.at(-1).items || []).find(i => i.id === 'cap');
  s = await say('골이 취소됐어요. 점수는 그대로 1-0.', { k: 'varus' }); assert.ok(s, 'said while the match goes on');
  m.replay = 'True'; await go(0); await go(8000); await go(20000);
  assert.ok(capNow() && capNow().say, 'still there in the replay'); assert.equal(words(capNow().say).join(' '), '골이 취소됐어요. 점수는 그대로 1-0.'); assert.ok(capNow().ttl > 20);
  m.replay = 'False'; await go(1000); assert.ok(!capNow(), 'gone with the replay');
  m.replay = 'True'; now += 90000; s = await say('상대 골이 취소됐어요.', { k: 'varthem' }); assert.ok(s, 'told only once the replay has begun');
  await go(95000); assert.ok(!capNow(), 'not for ever'); s = await say('조금만 더 버티면 돼요.', { k: 'chat' }); assert.ok(!s, 'another line waits for the match');
  m.replay = 'False'; now += 60000; await go(0);
  m.period = 'Half Time'; m.time = '45:00';

  on = ['board', 'cap']; now += 60000; await go(0); await go(60000);
  s = await say('이제 후반을 준비해요.<span class="ht-st"><span class="ht-k"><i>xG</i> <b>0.81</b><u>:</u><b>0.89</b></span></span>', { k: 'half' });
  assert.ok(s && s.mn === '전반 끝' && !s.z, 'the board shows the half-time figures itself: the 비서 brings words only');

  m.period = 'Full Time'; m.time = '90:00'; feed = null; now += 60000; await go(0); await go(300);
  const end = posts.at(-1).items.find(i => i.id === 'cap');
  assert.ok(end && end.say, 'the closing words reach FM'); assert.equal(end.say.mn, '1 : 0 승'); assert.equal(end.say.z.nm, 'Tomoki Iwata');
  assert.deepEqual(end.say.z.st.map(x => x.join(' ')), ['8.8 평점', '1 골']);
  await go(16000); assert.ok(!(posts.at(-1).items || []).some(i => i.id === 'cap'), 'over after its time');
  console.log('PASS cap_say ' + folder);
})().catch(e => { console.error(e); process.exit(1); });
