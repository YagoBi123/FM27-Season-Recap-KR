/* Settings only. Never loads the match evaluator to show an example. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || !Y.mods || Y.mods.addonbuilder) return;
  const specs = {
    cond:   { def:1, title:'선수 체력', subject:'우리 팀 · 현재 뛰는 선수', unit:'%', op:'미만', lo:1, hi:100, step:1, n:60, where:'toast',
      help:'교체되거나 퇴장한 선수는 제외해요. 체력 기록이 없는 선수도 건너뛰어요.',
      note:'기준보다 낮아지는 순간 한 번 알려요. 여러 명이면 한 줄로 묶어요.' },
    yellow: { title:'우리 팀 누적 경고', subject:'이번 경기 · 우리 팀 전체', unit:'장', op:'이상', lo:1, hi:11, step:1, n:4, where:'toast',
      help:'이번 경기의 팀 경고만 세요. 선수의 대회 누적 경고나 출전 정지를 뜻하지 않아요.',
      note:'기준에 처음 도달할 때만 알려요. 선수 카드와 겹쳐도 한 줄만 보여 줘요.' },
    xg:     { title:'상대 xG 급증', subject:'상대 팀 · 최근 10분 증가량', unit:'xG', op:'이상', lo:.01, hi:10, step:.01, n:.5, where:'toast',
      help:'최근 10분 동안 늘어난 상대 xG를 비교해요. 기록이 끊기면 10분을 다시 채워요.',
      note:'기준 아래로 내려갔다가 다시 도달해야 해요. 알림 간격은 최소 10분이에요.' },
    inj:    { def:1, title:'우리 선수 부상', subject:'우리 팀 · 뛰는 선수', unit:'', op:'', lo:1, hi:1, step:1, n:1, where:'toast', fixed:'부상 시',
      help:'FM 경기 기록에 우리 선수 부상이 새로 뜨면 한 번 알려요. 교체는 FM에서 직접 해 주세요.' },
    card:   { def:1, title:'우리 선수 카드', subject:'우리 팀 · 경고와 퇴장', unit:'', op:'', lo:1, hi:1, step:1, n:1, where:'toast', fixed:'경고·퇴장 시',
      help:'경고나 퇴장을 받은 선수의 이름을 알려요. 경고라면 한 장 더 받으면 퇴장이라는 안내를 덧붙여요.' },
    foul:   { title:'경고 뒤 추가 파울', subject:'우리 팀 · 경고를 받고 뛰는 선수', unit:'회', op:'이상', lo:1, hi:3, step:1, n:1, where:'caption',
      help:'경고가 나온 다음 분부터 파울을 세요. 54분에 경고를 받았다면 55분부터 세요.',
      note:'한 선수에게 경기당 한 번만 알려요. 교체되거나 퇴장한 선수는 제외해요.' },
    loss:   { title:'잦은 소유권 상실', subject:'우리 선수 한 명 · 최근 10분', unit:'회', op:'이상', lo:2, hi:8, step:1, n:4, where:'toast',
      help:'최근 10분 내내 뛴 선수가 이 시간 동안 공을 잃은 횟수를 세요.',
      note:'기준 아래로 줄었다가 다시 도달해야 해요. 선수마다 최소 10분 간격으로 두 번까지 알려요.' },
    air:    { title:'공중볼 경합 열세', subject:'우리 선수 한 명 · 공중볼 경합 승률', unit:'%', op:'이하', lo:10, hi:50, step:5, n:20, where:'toast',
      help:'공중볼 경합을 5회 이상 치른 선수만 살펴봐요. 5번째부터 승률이 기준 이하면 알려요.',
      note:'같은 선수는 경기당 한 번만 알려요. 전체 경합 수와 승리 횟수가 맞지 않으면 기다려요.' },
    dry:    { title:'우리 팀 무슈팅', subject:'우리 팀 · 슈팅이 없던 시간', unit:'분', op:'연속', lo:5, hi:25, step:5, n:15, where:'caption',
      help:'마지막 슈팅 뒤로 얼마나 지났는지 살펴봐요. 전반과 후반을 이어서 세지 않아요.',
      note:'슈팅이 없으면 반복하지 않아요. 다음 슈팅 이후에 다시 시간을 재요.' },
    chance: { title:'기회 창출 증가', subject:'우리 팀 · 최근 10분간 만든 기회', unit:'회', op:'이상', lo:2, hi:6, step:1, n:3, where:'toast',
      help:'최근 10분 동안 새로 만든 기회만 세요. 같은 순간에 골을 넣으면 득점을 먼저 알려요.',
      note:'기준 아래로 줄었다가 다시 도달해야 해요. 최소 15분 간격으로 경기당 두 번까지 알려요.' },
    blank:  { title:'무득점 속 xG 누적', subject:'우리 팀 · 첫 골 전 누적 기대 득점', unit:'xG', op:'이상', lo:.5, hi:3, step:.1, n:1, where:'toast',
      help:'우리 팀이 아직 골을 넣지 못한 상태에서 누적 xG가 기준에 도달하면 알려요.',
      note:'경기당 한 번만 알려요. 골이 들어간 순간이나 득점 판독 중에는 알리지 않아요.' },
    keypass:{ title:'상대 키패스 집중', subject:'상대 선수 한 명 · 이번 경기 키패스', unit:'회', op:'이상', lo:2, hi:6, step:1, n:3, where:'toast',
      help:'현재 뛰는 상대 선수의 키패스가 기준에 도달하면 해당 선수를 알려요.',
      note:'같은 선수는 경기당 한 번만 알려요. 한 번에 여러 개가 늘어도 실제 기록을 한 번만 보여 줘요.' },
    multi:  { title:'상대 다중 교체', subject:'상대 팀 · 같은 분에 새로 들어온 선수', unit:'명', op:'이상', lo:2, hi:5, step:1, n:2, where:'toast',
      help:'교체 명단과 투입 시각을 함께 확인해요. 같은 선수는 한 번만 세요.',
      note:'같은 분에 나온 교체는 한 번만 알려요. 세 명 이상이면 인원만 보여 줘요.' },
    impact: { title:'상대 교체 선수 유효슛', subject:'상대 교체 선수 · 첫 유효슛까지 걸린 시간', unit:'분', op:'이내', lo:5, hi:20, step:5, n:10, where:'toast',
      help:'투입 시점부터 확인한 선수만 살펴봐요. 정한 시간 안에 첫 유효슛이 나오면 알려요.',
      note:'교체 선수마다 한 번만 알려요. 골이 된 슈팅은 득점 안내를 우선해요.' },
    lead:   { title:'리드 중 슈팅 허용', subject:'우리 팀 · 한 골 차로 앞선 최근 5분', unit:'회', op:'이상', lo:2, hi:6, step:1, n:3, where:'caption',
      help:'최근 5분 내내 한 골 차로 앞섰을 때만 상대 슈팅을 세요. 골 차가 바뀌면 처음부터 다시 세요.',
      note:'기준 아래로 줄었다가 다시 도달해야 해요. 알림 간격은 최소 10분이에요.' },
    adv:    { title:'수적 우세 무득점', subject:'우리 팀 · 수적 우세 이후 무득점 시간', unit:'분', op:'연속', lo:5, hi:20, step:5, n:10, where:'toast',
      help:'상대 퇴장으로 우리 팀의 출전 인원이 더 많아진 뒤, 득점 없이 흐른 시간을 재요.',
      note:'수적 우세가 이어지는 동안 한 번만 알려요. 우리 팀이 골을 넣으면 그 구간은 끝나요.' },
    level:  { title:'막판 동점 점검', subject:'정규 후반 · 동점일 때 양 팀 슈팅 비교', unit:'분', op:'도달 시', lo:70, hi:85, step:5, n:80, where:'caption',
      help:'정한 시각에 동점이면 직전 10분간 양 팀이 기록한 슈팅 수를 함께 알려요.',
      note:'정한 시각에 한 번만 확인해요. 그 뒤에 동점이 되거나 연장전에 들어가면 알리지 않아요.' }
  };
  const groups = [
    {id:'player', label:'선수', keys:['cond','inj','card','foul','loss','air']},
    {id:'flow', label:'팀 흐름', keys:['yellow','dry','chance','blank']},
    {id:'opponent', label:'상대', keys:['xg','keypass','multi','impact']},
    {id:'match', label:'경기 상황', keys:['lead','adv','level']}
  ];
  const ids = Object.keys(specs);
  const fmt = (k,v) => specs[k].step < 1 ? v.toFixed(2) : String(v);
  function valid(k,n) {
    const a=specs[k];
    if (!Number.isFinite(n) || n<a.lo || n>a.hi) return false;
    // Compare the decimal lattice in hundredths (e.g. 0.50, 0.60, ...).
    if (a.step<1) return Math.abs(n*100-Math.round(n*100))<1e-7 &&
      (Math.round(n*100)-Math.round(a.lo*100))%Math.round(a.step*100)===0;
    return Number.isInteger(n) && (n-a.lo)%a.step===0;
  }
  function decode(raw) {
    const x = raw === null ? {} : JSON.parse(raw);
    if (!x || typeof x!=='object' || Array.isArray(x) || Object.keys(x).some(k=>!ids.includes(k))) throw Error();
    const rules = {};
    for (const k of ids) {
      const a = specs[k], v = k in x ? x[k] : {on:raw===null && !!a.def,n:a.n,where:a.where};   // addon-def-v1: a new save starts with the a.def rules on
      if (!v || Object.keys(v).length!==3 || typeof v.on!=='boolean' || !valid(k,v.n) || !['caption','toast'].includes(v.where)) throw Error();
      rules[k] = {on:v.on,n:v.n,where:v.where};
    }
    return rules;
  }
  function summary(k,n) {
    const a=specs[k];
    if (a.fixed) return a.fixed;
    if (!valid(k,n)) return '기준 확인';
    switch(k) {
      case 'xg': return '10분 +'+fmt(k,n);
      case 'blank': return fmt(k,n)+' xG';
      case 'level': return n+'분 동점';
      case 'loss': case 'chance': return '10분 '+n+'회';
      case 'lead': return '5분 '+n+'회';
      case 'multi': return '같은 분 '+n+'명';
      default: return fmt(k,n)+a.unit+' '+a.op;
    }
  }
  // Sample data stays local to the dialog. Each row describes a meaningful crossing.
  function preview(k,n) {
    function series(text,minute,values) {
      return {text, rows:values.map((v,i)=>[(minute+i-1)+'분',v,['대기','한 번 표시','반복 안 함'][i]])};
    }
    function count(text,minute=68,unit='회') {
      return series(text,minute,[n-1,n,n+1].map(v=>v+unit));
    }
    switch(k) {
      case 'cond': {
        const low=Math.max(0,n-2);
        return series('8번 J. Smith 체력 '+low+'%',68,[n,low,Math.max(0,low-1)].map(v=>v+'%'));
      }
      case 'yellow': return series('이번 경기 우리 팀 경고 누적 '+n+'장',68,[n-1,n,n].map(v=>v+'장'));
      case 'xg': return series('최근 10분 상대 xG +'+fmt(k,n),68,[n-.01,n,n+.02].map(v=>'+'+fmt(k,v)));
      case 'inj': return {text:'부상: 8번 J. Smith'};
      case 'card': return {text:'경고: 8번 J. Smith · 한 장 더면 퇴장'};
      case 'foul': return {text:'6번 한도윤 · 경고 뒤 파울 '+n+'회',rows:[
        ['54분','경고 발생','기준 기록'],['58분','파울 '+n+'회','한 번 표시'],['63분','파울 '+(n+1)+'회','반복 안 함']]};
      case 'loss': return count('8번 박지후 · 10분간 소유권 상실 '+n+'회');
      case 'air': {
        const tries=Math.max(5,Math.ceil(100/n));
        return series('4번 최현민 · 공중볼 '+tries+'회 중 1회 승리',68,
          [tries-1,tries,tries+1].map(v=>'1승 / '+v+'회'));
      }
      case 'dry': return count('우리 팀, '+n+'분째 슈팅이 없어요',52+n,'분 경과');
      case 'chance': return count('우리 팀 · 10분간 기회 '+n+'회 창출');
      case 'blank': return series('우리 팀 xG '+fmt(k,n+.04)+' · 아직 무득점',68,
        [n-.04,n+.04,n+.04].map(v=>fmt(k,v)+' xG'));
      case 'keypass': return count('상대 10번 · 이번 경기 키패스 '+n+'회');
      case 'multi': return {text:'상대 '+n+'명 교체'+(n===2?' · 14번, 19번 투입':''),rows:[
        ['68분',n+'명 투입','명단 확인'],['68분',n+'명 확정','한 번 표시'],['69분','같은 명단','반복 안 함']]};
      case 'impact': return {text:'상대 19번 · 투입 4분 만에 유효슛',rows:[
        ['62분','교체 투입','기준 기록'],['66분','첫 유효슛','한 번 표시'],['67분','두 번째 슛','반복 안 함']]};
      case 'lead': return count('한 골 차 리드 · 5분간 슈팅 '+n+'회 허용',77,'회 허용');
      case 'adv': return count('수적 우세 이후 '+n+'분째 무득점',58+n,'분 경과');
      case 'level': return series('동점 · 10분간 슈팅 우리 1회, 상대 4회',n,['동점','동점','동점']);
    }
  }
  let currentDialog;
  function open(api) {
    if (currentDialog) { currentDialog.close(); currentDialog.remove(); currentDialog=null; }
    const doc = document;
    if (!doc.getElementById('yg-addonbuilder-style')) {
      const css=doc.createElement('link');
      css.id='yg-addonbuilder-style'; css.rel='stylesheet';
      css.href='/v6-addonbuilder.css?b='+encodeURIComponent(window.BUILD_TAG||'1'); doc.head.appendChild(css);
    }
    let raw, cfg, blocked=false, key='cond';
    try { raw=localStorage.getItem(api.key); cfg=decode(raw); }
    catch (_) { blocked=true; cfg=decode(null); }
    const el=doc.createElement('dialog');
    el.id='yg-addon-alerts'; el.setAttribute('aria-labelledby','aa-title');
    const tabs=groups.map(g=>{
      const rows=g.keys.map(k=>'<div class="aa-tab"><button type="button" data-item="'+k+'"><b>'+specs[k].title+
        '</b><small></small></button><input type="checkbox" role="switch" aria-label="'+specs[k].title+' 사용" data-allow="'+k+'"></div>').join('');
      return '<details data-group="'+g.id+'"'+(g.keys.includes(key)?' open':'')+'><summary><b>'+g.label+
        '</b><small data-count></small></summary>'+rows+'</details>';
    }).join('');
    el.innerHTML=`
      <header><div><small>설정　/　경기 중</small><h2 id="aa-title">조건 알림</h2></div><strong class="aa-club"></strong>
        <button type="button" data-close>닫기</button></header>
      <div class="aa-cols">
        <section class="aa-nav"><h3>내 알림 <small data-total></small></h3>
          <div class="aa-groups">${tabs}</div>
          <p class="aa-fine">이 세이브에서 켠 조건만 확인해요.</p>
        </section>
        <section><h3 data-name></h3>
          <label>대상</label><b class="aa-subject"></b>
          <label for="aa-number">알림 기준</label>
          <div class="aa-val"><input type="number" id="aa-number" required inputmode="decimal"><b data-unit></b><span data-op></span></div>
          <small data-limit></small>
          <label>표시 위치</label>
          <div class="aa-choice" role="group" aria-label="표시 위치">
            <button type="button" data-dest="caption">비서 자막</button>
            <button type="button" data-dest="toast">작은 알림</button>
          </div>
          <p data-explain></p>
        </section>
        <section class="aa-preview"><h3>발동 미리보기 <small>예시 데이터</small></h3>
          <div class="aa-example"><b data-mode></b><strong data-result></strong></div>
          <div class="aa-steps"></div>
          <p data-note></p>
        </section>
      </div>
      <footer><button type="button" data-reset>이 조건 초기화</button><span role="status" aria-live="polite"></span>
        <button type="button" data-close>취소</button><button type="button" data-save-alerts>알림 저장</button></footer>`;
    doc.body.appendChild(el); currentDialog=el;
    const q=s=>el.querySelector(s), t=(s,v)=>{q(s).textContent=v;}, number=q('#aa-number');
    const status=v=>t('[role=status]',v), dest=where=>where==='caption'?'비서 자막':'작은 알림';
    t('.aa-club',api.club);
    // Use the same channel checks as addonalerts.run, without loading the match evaluator.
    function captionBlock(c) {
      if (!api.caption()) return '자막 꺼짐';
      if (Y.ovAllows && !Y.ovAllows('cap')) return '표시 모드 제한';
      if (!c || !api.coLevel || api.coLevel(c,'addon',65)!=='off') return '';
      if (c.freq==='off') return '비서 꺼짐';
      if (!c.where.live) return '경기 중 비서 꺼짐';
      if (c.muteTo>Date.now()) return '비서 쉬는 중';
      if (c.freq==='goal') return '비서 골만 알림';
      return c.mode==='urgent'?'비서 긴급만 알림':'비서 잡담 꺼짐';
    }
    function draw(change) {
      const r=cfg[key], a=specs[key], count=ids.filter(k=>cfg[k].on).length;
      const coach=api.coachCfg && api.coachCfg();
      const stops={caption:captionBlock(coach),toast:api.toast()?'':'작은 알림 꺼짐'};
      const reason=k=>cfg[k].on && stops[cfg[k].where], why=reason(key);
      t('[data-total]','켬 '+count+'개 / '+ids.length+'개');
      for (const g of groups) {
        const enabled=g.keys.filter(k=>cfg[k].on).length;
        const countNode=q('[data-group="'+g.id+'"] [data-count]');
        const missed=g.keys.filter(reason).length;
        countNode.textContent='켬 '+enabled+'개'+(missed?' · 막힘 '+missed+'개':'');
        countNode.classList.toggle('aa-on',enabled>0);
      }
      ids.forEach(k=>{
        const b=q('[data-item="'+k+'"]'), item=cfg[k];
        b.setAttribute('aria-pressed',String(key===k));
        const stop=reason(k);
        b.querySelector('small').textContent=summary(k,item.n)+(stop?'\n'+stop:'');
        b.classList.toggle('aa-blocked',!!stop);
        b.classList.toggle('aa-error',!valid(k,item.n));
        q('[data-allow="'+k+'"]').checked=item.on;
      });
      t('[data-name]',a.title); t('.aa-subject',a.subject); t('[data-unit]',a.unit); t('[data-op]',a.op);
      el.classList.toggle('aa-fixed',!!a.fixed);
      t('[data-limit]',a.fixed?'':fmt(key,a.lo)+' ~ '+fmt(key,a.hi)+a.unit+'  ·  '+fmt(key,a.step)+(key==='air'?'%p':a.unit)+'씩');
      if(change){number.min=a.lo; number.max=a.hi;number.step=a.step;number.value=valid(key,r.n)?fmt(key,r.n):'';}
      el.querySelectorAll('[data-dest]').forEach(b=>b.setAttribute('aria-pressed',String(r.where===b.dataset.dest)));
      t('[data-dest="toast"]',why && r.where==='caption' && !stops.toast?'작은 알림으로 변경':'작은 알림');
      const card=key==='card' && !stops.caption && coach && api.coLevel && api.coLevel(coach,'card:x',70)!=='off';
      t('[data-explain]',a.help+(r.where==='toast'?(stops.toast?' 작은 알림이 꺼져 있어 알림함에만 남아요.':' 야고비 창 구석과 알림함에 표시해요.'):'')+
        (card?' 경고는 비서가 직접 말해서 이 조건은 퇴장만 따로 알려요.':''));
      const error=ids.find(k=>!valid(k,cfg[k].n)), ok=valid(key,r.n);
      number.setAttribute('aria-invalid',String(!ok));
      q('[data-save-alerts]').disabled=blocked||!!error;
      const quiet=ids.some(reason);
      status(blocked?'설정을 읽지 못했어요. 기존 값을 보호하기 위해 저장을 멈췄어요.':
        error?specs[error].title+' 기준을 허용 범위에 맞춰 주세요.':quiet?'막힌 조건을 골라 표시 위치를 확인해 주세요. 다른 설정은 그대로 둬요.':
        'FM 읽기 전용  ·  기록이 없거나 다시 보기 중이면 알리지 않아요.');
      t('[data-mode]',dest(r.where)+'  /  '+(why || (r.on?'사용 중':'꺼짐 · 예시만 표시')));
      const sample=ok?preview(key,r.n):{text:'기준을 확인해 주세요.'};
      t('[data-result]',sample.text);
      const steps=q('.aa-steps'); steps.replaceChildren();
      for (const words of sample.rows || []) {
        const row=doc.createElement('div');
        for (const word of words) {
          const cell=doc.createElement('span'); cell.textContent=word; row.appendChild(cell);
        }
        steps.appendChild(row);
      }
      t('[data-note]',a.note || '새로 생긴 일만 알려요. 다시 보기 중에 생긴 일은 다시 보기가 끝난 뒤 알려요.');
    }
    el.addEventListener('input',e=>{
      const k=e.target.dataset.allow;
      if (k) {cfg[k].on=e.target.checked;key=k;draw(true);}
      else if (e.target===number) {cfg[key].n=number.valueAsNumber;draw(false);}
    });
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const f=b.dataset;
      if ('close' in f) return el.close();
      if (f.item) key=f.item;
      if (f.dest) cfg[key].where=f.dest;
      if ('reset' in f) cfg[key]=decode(null)[key];
      if ('saveAlerts' in f) {
        if (blocked || !api.current()) return status('세이브가 바뀌었어요. 다시 열어 주세요.');
        if (ids.some(k=>!valid(k,cfg[k].n))) return;
        try {
          if (localStorage.getItem(api.key)!==raw) return status('다른 창에서 설정을 바꿨어요. 다시 열어 주세요.');
          localStorage.setItem(api.key,JSON.stringify(cfg));
        } catch (_) { return status('저장할 수 없어요. 저장 공간을 확인해 주세요.'); }
        el.close(); api.apply(); return;
      }
      draw(true);
    });
    el.addEventListener('close',()=>{if(currentDialog===el)currentDialog=null;el.remove();},{once:true});
    el.addEventListener('keydown',e=>e.stopPropagation());
    draw(true);el.showModal();
  }
  Y.mods.addonbuilder={open};
})();
