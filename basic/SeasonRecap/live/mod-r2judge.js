/* Finished-match card games. Only the active dialog keeps picks and ballots. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.r2judge) return;
  const e = Y.esc, clean = s => String(Y.cleanName(s || '') || '').trim();
  const number = x => Number.isSafeInteger(x) && x >= 0;
  // LiveMatch.Detail serialises the score as strings. The archived live fallback uses numbers.
  const score = x => number(x) || (typeof x === 'string' && /^\d+$/.test(x) && number(+x));
  function inSeason(day,season) {
    const y = +day.slice(0,4), start = +day.slice(5,7) >= 7 ? y : y-1;
    if (/^\d{4}$/.test(season)) return y === +season;
    const m = /^(\d{4})[/-](\d{2}|\d{4})$/.exec(season);
    return m && +m[1] === start && String(start+1).endsWith(m[2]);
  }
  const date = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10) === s;
  const marks = ['한 번 더 보고 싶어요','무난했어요','아쉬웠어요'];
  const topics = ['득점','키패스','가로채기'], rounds = ['슈팅','키패스','가로채기'];
  const hand = i => i ? 'B' : 'A';
  const sum = list => list.reduce((a,b) => a+b,0);
  const pressed = b => ' aria-pressed="' + !!b + '"';
  const act = (key,label,main,disabled) => '<button type="button" data-rj="' + key + '" class="r2-btn' +
    (main ? ' r2-primary' : '') + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
  const hint = html => '<p class="r2-sub">' + html + '</p>';
  const title = html => '<h3 class="r2-title">' + html + '</h3>';
  const panel = html => '<section class="r2-panel rj-col">' + html + '</section>';
  const grid = (a,b) => '<div class="rj-grid">' + panel(a) + panel(b) + '</div>';
  const photo = p => '<span class="rj-shirt" aria-hidden="true"><i>' + e(p.no || p.name.charAt(0)) + '</i></span>';
  const name = p => '<b title="' + e(p.name) + '">' + e(p.name) + '</b>';
  const star = (p,small) => '<div class="rj-star">' + photo(p) + '<div>' + hint(small) + name(p) + '</div></div>';

  // A match row has a full name but often no player ID. Never join by surname,
  // number, or list order. A player's other album editions give no extra turns.
  function reports({d,cards}) {
    const people = new Map(), ambiguous = new Set(), ids = new Map(), squad = new Map();
    for (const p of d.squad || []) {
      const n = clean(p?.name);
      if (squad.has(n)) ambiguous.add(n);
      squad.set(n,p?.id);
    }
    for (const c of cards?.list || []) {
      if (c?.club !== d.club || c.sea !== d.season || !c.k || !c.id || !c.n) continue;
      const n = clean(c.n), id = String(c.id);
      if ((people.has(n) && people.get(n) !== id) || (squad.get(n) && String(squad.get(n)) !== id)) ambiguous.add(n);
      if (ids.has(id) && ids.get(id) !== n) { ambiguous.add(n); ambiguous.add(ids.get(id)); }
      people.set(n,id);
      ids.set(id,n);
    }
    for (const n of ambiguous) people.delete(n);
    const archive = Y.mcStore(d), games = [], seen = new Set(), duplicate = new Set();
    for (const r of archive.list || []) {
      const day = r?.date?.slice?.(0,10);
      if (!r?.id || !date(day) || day > d.gameDate || day < d.clubJoined || !inSeason(day,d.season) ||
          !r.comp || r.friendly || Y.isFriendlyComp(r.comp) || r.multi || r.replay || r.done === false ||
          (r.live && !r.done) || (r.season && r.season !== d.season) || (r.club && r.club !== d.club) ||
          (archive.live?.id === r.id && !archive.live.done) || !score(r.hs) || !score(r.as) ||
          !r.home || !r.away || r.home === r.away || r.id !== [r.date,r.home,r.away].join('|')) continue;
      const home = d.club === r.home, opp = home ? r.away : r.home;
      if ((!home && d.club !== r.away) || (r.mineHome != null && home !== r.mineHome)) continue;
      if (seen.has(r.id)) duplicate.add(r.id);
      seen.add(r.id);
      const src = home ? r.hMen : r.aMen;
      if (!Array.isArray(src) || !src.length) continue;
      const names = src.map(p => clean(p?.name));
      const men = src.map((p,i) => {
        const n = names[i], id = people.get(n), unique = n && names.indexOf(n) === names.lastIndexOf(n);
        const rating = Number.isFinite(p?.rating) && p.rating > 0 && p.rating <= 10 ? Math.round(p.rating*10) : null;
        return {name:n, no:number(p?.no) ? p.no : null,
          id:unique && id && (!p.id || String(p.id) === id) ? id : null, rating,
          stats:[p?.goals,p?.keyPasses,p?.interceptions], plays:[p?.shots,p?.keyPasses,p?.interceptions]};
      });
      const rated = men.filter(p => p.rating);
      for (const p of rated) {
        p.rank = 1 + rated.filter(x => x.rating > p.rating).length;
        p.tied = rated.some(x => x !== p && x.rating === p.rating);
      }
      const gf = +(home?r.hs:r.as), ga = +(home?r.as:r.hs);
      games.push({key:r.id,day,opp,home,comp:r.comp,gf,ga,
        label:day.slice(5).replace('-','.') + '  ' + opp + (home ? ' 홈' : ' 원정') + ' · ' + r.comp,
        men, full:new Set(names).size === names.length && !names.includes('') &&
          men.length >= 11 && men.every(p => p.stats.every(number)) &&
          sum(men.map(p => p.stats[0])) <= gf && !r.fromLive});
    }
    return games.filter(g => !duplicate.has(g.key)).sort((a,b) => b.day.localeCompare(a.day));
  }

  // d.fixtures, unlike recent or the browser archive, contains the season's
  // full competitive schedule (up to 90 rows). Require a completed calendar
  // month and a one-to-one match with every final player report in that month.
  function months(d,games) {
    const list = [], fx = d.fixtures;
    if (!Array.isArray(fx) || fx.some(f => !date(f?.d))) return list;
    const last = fx.length >= 90 ? fx[fx.length-1].d.slice(0,7) : '';
    for (const key of new Set(games.map(g => g.day.slice(0,7)))) {
      if (key >= d.gameDate.slice(0,7) || key + '-01' < d.clubJoined || (last && key >= last)) continue;
      const rows = fx.filter(f => f.d.startsWith(key)), played = games.filter(g => g.day.startsWith(key));
      if (rows.length !== played.length || new Set(rows.map(f => f.d)).size !== rows.length ||
          !rows.every(f => /^[WDL]$/.test(f.r) && played.some(g => g.full && g.day === f.d &&
            g.opp === f.o && g.comp === f.c && g.home === f.h && g.gf === f.gf && g.ga === f.ga))) continue;
      const totals = new Map(), blocked = new Set();
      for (const g of played) for (const p of g.men) {
        if (!p.id) { blocked.add(p.name); continue; }
        if (!totals.has(p.id)) totals.set(p.id,{...p,stats:[0,0,0]});
        const a = totals.get(p.id);
        a.stats = a.stats.map((v,i) => v + p.stats[i]);
      }
      const pool = Array.from(totals.values()).filter(p => !blocked.has(p.name));
      if (pool.length >= 3) list.push({key,pool,label:key.slice(0,4) + '년 ' + Number(key.slice(-2)) +
        '월 · 공식 경기 ' + rows.length + '경기',fixtures:rows});
    }
    return list;
  }

  function items(ctx) {
    const {d} = ctx, out = [];
    if (!d?.club || !d.season || !date(d.gameDate) || (d.liveMatch?.match?.live && !d.liveMatch.match.done)) return out;
    const games = reports(ctx);
    function add(id, rows, draw) {
      if (!rows.length) return;
      out.push({id, render(c) {
        Y.esCss('r2judgeCss','v6-r2judge.css');
        const v = c.v, g = rows.find(x => x.key === v.key) || rows[0];
        const stamp = JSON.stringify([id,g.key,g.comp,g.gf,g.ga,g.fixtures,g.pool]);
        if (v.stamp !== stamp || (v.long && !c.owned(id))) reset(v,g.key,stamp);
        const options = rows.map((x,i) => '<option value="' + i + '"' + (x === g ? ' selected' : '') + '>' + e(x.label) + '</option>').join('');
        const label = rows.length > 1 ? '<select class="r2-select" aria-label="' + (id === 'vote' ? '월' : '경기') +
          ' 선택" data-rj-select>' + options + '</select>' : '<b>' + e(g.label) + '</b>';
        const resetButton = v.done && id!=='eye' ? '' : act('reset','처음부터');
        return '<div class="rj"><div class="rj-head">' + label + resetButton + '</div>' + draw(c,g.pool) + '</div>';
      },bind(c) {
        const v = c.v, pool = rows.find(x => x.key === v.key).pool;
        const active = c.root.querySelector('.rj-table [aria-pressed=true], .rj-roster [aria-pressed=true]');
        if (active && id==='eye') {
          const list = active.parentElement;
          list.scrollTop = active.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight-active.offsetHeight)/2;
        }
        c.root.querySelector('[data-rj-select]')?.addEventListener('change',event => {
          v.key = rows[+event.target.value].key;
          c.refresh();
        });
        c.root.querySelector('.rj').addEventListener('click',event => {
          const btn = event.target.closest('[data-rj]');
          if (!btn || btn.disabled || !c.root.isConnected) return;
          const [cmd,arg] = btn.dataset.rj.split('-');
          if (cmd === 'reset') reset(v,v.key,v.stamp);
          else if (cmd === 'long') {
            if (!c.owned(id)) return;
            reset(v,v.key,v.stamp);
            v.long = true;
          } else if (id === 'eye') eyeMove(v,pool,cmd,+arg);
          else if (id === 'vote' && (cmd !== 'jury' || c.owned(id))) voteMove(v,cmd,+arg);
          else duelMove(v,cmd,+arg);
          c.refresh();
        });
      }});
    }
    const eligible = test => games.map(g => ({...g,pool:g.men.filter(p => p.id && test(p))}));
    add('eye',eligible(() => true).filter(g => g.pool.some(p => p.rating)),eye);
    add('vote',months(d,games),vote);
    add('duel',eligible(p => p.plays.every(number)).filter(g => g.pool.length >= 6),duel);
    return out;
  }
  function reset(v,key,stamp) {
    Object.assign(v,{key,stamp,long:false,idx:0,marks:[],done:false,picks:[],ballots:[],votes:[0,0,0],
      voting:false,hands:[[],[]],step:0,used:[],show:false});
  }
  function roster(pool, render) {
    return '<div class="rj-roster">' + pool.map((p,i) => {
      const {tag,active,disabled,side} = render(p,i);
      return '<button type="button" data-rj="pick-' + i + '" class="rj-player ' + (side || '') + '"' +
        pressed(active) + (disabled ? ' disabled' : '') + '>' + photo(p) + '<span>' + name(p) +
        (tag ? '<small>' + tag + '</small>' : '') + '</span></button>';
    }).join('') + '</div>';
  }
  function eyeMove(v,pool,cmd,i) {
    if (cmd === 'pick') v.idx = i;
    if (cmd === 'reveal') {
      if (!v.marks[v.idx]) v.idx = v.marks.findIndex(Boolean);
      v.done = true;
    }
    if (cmd === 'mark') {
      v.marks[v.idx] = marks[i];
      const next = pool.findIndex((p,k) => !v.marks[k]);
      if (next !== -1) v.idx = next;
    }
  }
  function eye({v},pool) {
    const n = v.marks.filter(Boolean).length, player = pool[v.idx];
    const rank = p => p.rating ? (p.rating/10).toFixed(1) + ' · ' + (p.tied?'공동 ':'') + p.rank + '위' : '평점 없음';
    const left = title(v.done ? '우리 팀 평점순' : '출전 카드 · ' + n + ' / ' + pool.length) +
      (v.done ? '<div class="rj-table">' + pool.map((p,i) => ({p,i})).sort((a,b) => b.p.rating-a.p.rating).map(({p,i}) =>
        '<button type="button" data-rj="pick-' + i + '"' + pressed(i===v.idx) + '>' + name(p) + '<span>' +
        (v.marks[i] || '—') + '</span><strong>' + rank(p) + '</strong></button>').join('') + '</div>' :
        roster(pool,(p,i) => ({tag:v.marks[i],active:i===v.idx})));
    const right = star(player,v.done ? '내가 본 선수' : '어떻게 보셨어요?') +
      (v.done ? '<div class="rj-result"><b>' + (v.marks[v.idx] || '감상을 남기지 않았어요') + '</b><strong>' +
        rank(player) + '</strong></div>' + hint('우리 팀에서 평점이 있는 선수끼리 비교했어요. 같은 평점은 공동 순위예요.') :
        '<div class="rj-marks">' + marks.map((m,i) => '<button type="button" class="r2-btn" data-rj="mark-' + i + '"' +
        pressed(m===v.marks[v.idx]) + '>' + m + '</button>').join('') + '</div>' +
        act('reveal','뒤집어 평점 보기',true,!n) + hint('감상을 한 장만 남겨도 평점을 볼 수 있어요.'));
    return grid(left,right);
  }

  function mode(c,id,ready,text) {
    if (!ready || c.v.long) return '';
    return c.owned(id) ? act('long',text) : c.pay(id,true,c.v.stamp);
  }

  function voteMove(v,cmd,i) {
    if (cmd === 'pick') {
      if (v.picks.includes(i)) v.picks = v.picks.filter(x => x!==i);
      else if (v.picks.length < 3) v.picks.push(i);
    }
    if (cmd === 'start' || cmd === 'jury') { v.long = cmd === 'jury'; v.voting = true; }
    if (cmd === 'add' && sum(v.votes) < 3) ++v.votes[i];
    if (cmd === 'sub' && v.votes[i] > 0) --v.votes[i];
    if (cmd === 'cast' && sum(v.votes) === 3) {
      v.ballots.push(v.votes);
      v.votes = [0,0,0];
      v.done = !v.long || v.ballots.length === 2;
    }
  }
  // Sixth-votes permit exact halves and thirds, even for the combined jury.
  function verdict(ps,ballots) {
    const weights = topics.map((t,i) => sum(ballots.map(b => b[i])));
    const points = ps.map(() => 0);
    weights.forEach((n,i) => {
      const best = Math.max(...ps.map(p => p.stats[i]));
      const winners = ps.filter(p => p.stats[i] === best);
      ps.forEach((p,k) => { if (p.stats[i] === best) points[k] += 6*n/winners.length; });
    });
    return points;
  }
  const fraction = n => (n < 6 && n ? '' : Math.floor(n/6)) + ['','⅙','⅓','½','⅔','⅚'][n%6] + '표';
  function vote(c,pool) {
    const {v} = c, ps = v.picks.map(i => pool[i]), left = 3-sum(v.votes);
    if (!v.voting) return grid(title('이달의 후보를 세 명 골라요 · ' + ps.length + ' / 3') +
      roster(pool,(p,i) => ({tag:p.stats.join('  ·  '),active:v.picks.includes(i),
        disabled:ps.length===3 && !v.picks.includes(i)})),
      title('내가 뽑는 이달의 선수') + hint('카드에는 득점 · 키패스 · 가로채기 순으로 이달의 합계가 보여요. ' +
        '세 부문에 표 세 개를 나누면 각 부문 1위가 표를 받아요.') +
      '<div class="rj-slots">' + topics.map((t,i) => '<div><span>' + (i+1) + '</span>' +
        (ps[i] ? name(ps[i]) : '후보를 골라 주세요') + '</div>').join('') + '</div>' +
      act('start','혼자 심사하기',true,ps.length!==3) +
      (c.owned('vote') ? act('jury','두 사람이 따로 심사하기',false,ps.length!==3) : mode(c,'vote',true)));
    const points = v.done ? verdict(ps,v.ballots) : null;
    const top = points && Math.max(...points);
    const common = title(v.done ? '내가 뽑은 이달의 선수' : '후보 세 명의 월간 기록') +
      '<div class="rj-stats"><div><b>선수</b>' + topics.map(t => '<span>'+t+'</span>').join('') + '</div>' +
      ps.map((p,i) => '<div' + (points?.[i]===top ? ' class="rj-win"' : '') + '>' + name(p) +
        p.stats.map((x,k) => '<span' + (ps.every(q => q.stats[k]<=x) ? ' class="rj-top"' : '') +'>'+x+'</span>').join('') + '</div>').join('') +
      (points ? v.ballots.map((b,i) => '<div><b>' + (v.long ? hand(i)+' 심사' : '내 선택') + '</b>' +
        b.map(x => '<span>'+x+'표</span>').join('') + '</div>').join('') : '') + '</div>' +
      hint('공동 1위는 해당 부문의 표를 똑같이 나눠요. FM 공식 수상 기록과는 별개예요.');
    if (v.done) return grid(common,title(points.filter(x=>x===top).length>1 ? '공동 수상' : '최다 득표') +
      ps.map((p,i) => ({p,n:points[i]})).sort((a,b)=>b.n-a.n).map(({p,n}) =>
        '<div class="rj-tally' + (n===top?' rj-win':'')+'">' + photo(p) + name(p) + '<strong>' +
        fraction(n) + '</strong></div>').join('') + act('reset','다시 심사하기',true));
    const who = v.long ? hand(v.ballots.length)+' 심사위원' : '내 한 표';
    return grid(common, title(who + ' · 남은 표 ' + left + '개') +
      hint(v.long ? '혼자 화면을 보고 표를 나눠 주세요. 두 분이 마치면 함께 공개해요.' : '한 부문에 세 표를 모두 줘도 돼요.') +
      topics.map((t,i) => '<div class="rj-weight"><b>'+t+'</b>' + act('sub-'+i,'−',false,!v.votes[i]) +
        '<strong>' + v.votes[i] + '표</strong>' + act('add-'+i,'+',false,!left) + '</div>').join('') +
      act('cast',v.long && !v.ballots.length ? '내 표 가리고 B에게 넘기기' : '수상자 보기',true,left!==0));
  }

  function duelMove(v,cmd,i) {
    const n = v.long ? 6 : 3;
    if (cmd === 'pick' && !v.voting && !v.picks.includes(i)) v.picks.push(i);
    if (cmd === 'undo') v.picks.pop();
    if (cmd === 'start') {
      v.voting = true;
      v.picks.forEach((x,j) => v.hands[j%2].push(x));
    }
    if (cmd === 'play' && !v.show && !v.used.includes(i) && v.hands[v.used.length%2].includes(i)) {
      v.used.push(i);
      v.show = v.used.length%2===0;
    }
    if (cmd === 'next') {
      ++v.step;
      v.show = false;
      v.done = v.step===n;
    }
  }
  function duel(c,pool) {
    const {v} = c, n = v.long ? 6 : 3, size = v.picks.length, full = size===n*2;
    if (!v.voting) return grid(title(full ? '두 사람의 패가 준비됐어요' : hand(size%2)+' 차례 · 한 장을 골라요') +
      roster(pool,(p,i) => {
        const j = v.picks.indexOf(i);
        return {tag:j<0?'':hand(j%2)+'의 패',disabled:full || j>=0,side:j<0?'':'rj-' + hand(j%2)};
      }),
      title(n + '판 승부 · ' + n + '장씩') + hint('A와 B가 번갈아 패를 골라요. 슈팅 → 키패스 → 가로채기 순서로 겨뤄요.' +
        (v.long ? ' 세 부문을 한 번씩 더 겨뤄요.' : '')) +
      '<div class="rj-hands">' + [0,1].map(i => '<div><b>' + hand(i) + '</b>' +
        Array.from({length:n},(_,j) => {
          const p = pool[v.picks[j*2+i]];
          return p ? photo(p) : '<i>·</i>';
        }).join('') + '</div>').join('') + '</div>' +
      hint('카드는 한 번만 내요. 수치가 높으면 이기고 같으면 비겨요.') +
      '<div class="rj-actions">' + act('undo','한 장 취소',false,!size) + act('start','승부 시작',true,!full) + '</div>' +
      mode(c,'duel',pool.length>=12,'여섯 판으로 바꾸기'));
    const score = [0,0], history = [];
    for (let j=0; j<Math.floor(v.used.length/2); ++j) {
      const k = j%3, a = pool[v.used[j*2]], b = pool[v.used[j*2+1]];
      const x = a.plays[k], y = b.plays[k];
      if (x!==y) ++score[x>y ? 0 : 1];
      history.push('<div class="rj-round"><span>' + name(a) + '</span><strong>' + x +
        '</strong><small>' + rounds[k] + '</small><strong>' + y + '</strong><span>' + name(b) + '</span></div>');
    }
    const board = title('A와 B의 승부 기록') + '<div class="rj-score"><span>A</span>' + score.join(' − ') +
      '<span>B</span></div>' + history.join('') + (!history.length ? hint('두 사람이 한 장씩 내면 실제 경기 기록이 보여요.') : '');
    const k = v.step%3, turn = v.used.length%2, result = (a,b) => a===b ? '무승부예요' : (a>b?'A':'B')+'가 이겼어요';
    if (v.done) return grid(board, title('최종 결과') + '<div class="rj-result"><strong>' + result(...score) +
      '</strong><b>' + n+'판 중 ' + (n-sum(score)) + '판을 비겼어요.</b></div>' + act('reset','다시 겨루기',true));
    const topic = title((v.step+1) + ' / ' + n + '판 · ' + rounds[k]);
    if (v.show) {
      const [a,b] = v.used.slice(-2).map(i => pool[i]);
      return grid(board,topic + star(a,'A · ' + a.plays[k] + '회') + star(b,'B · ' + b.plays[k] + '회') +
        title(result(a.plays[k],b.plays[k])) + act('next', v.step+1===n ? '최종 결과 보기' : '다음 판',true));
    }
    return grid(board, topic + hint(hand(turn)+' 차례예요. 이번에 낼 카드를 골라 주세요.') +
      '<div class="rj-plays">' + v.hands[turn].filter(i => !v.used.includes(i)).map(i =>
        '<button type="button" data-rj="play-'+i+'">' + photo(pool[i]) + name(pool[i]) + '</button>').join('') + '</div>');
  }
  Y.mods.r2judge = {items};
})(window.YG);
