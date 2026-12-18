/* Settings only. Never loads the match evaluator to show an example. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || !Y.mods || Y.mods.addonbuilder) return;
  const specs = {
    cond:   { title:'선수 체력', subject:'우리 팀 · 현재 뛰는 선수', unit:'%', op:'미만', lo:1, hi:100, step:1, n:60, where:'caption',
      help:'교체되거나 퇴장한 선수는 제외합니다. 현재 체력이 없는 선수는 건너뜁니다.' },
    yellow: { title:'우리 팀 누적 경고', subject:'이번 경기 · 우리 팀 전체', unit:'장', op:'이상', lo:1, hi:11, step:1, n:4, where:'toast',
      help:'이번 경기의 팀 경고만 셉니다. 선수의 대회 누적 경고나 출전 정지를 뜻하지 않습니다.' },
    xg:     { title:'상대 xG 급증', subject:'상대 팀 · 최근 10분 증가량', unit:'xG', op:'이상', lo:.01, hi:10, step:.01, n:.5, where:'toast',
      help:'같은 전후반 안에서 연속된 10분 기록이 필요합니다. 다시 알리려면 기준 아래로 내려갔다가 10분 이상 지난 뒤 다시 넘어야 합니다.' },
    // addon-inj-card-v1 (jacob 12-18): no threshold, only on/off + where
    inj:    { title:'우리 선수 부상', subject:'우리 팀 · 뛰는 선수', unit:'', op:'', lo:1, hi:1, step:1, n:1, where:'caption', fixed:'부상이 뜨면 바로',
      help:'FM 경기 기록에 우리 선수 부상이 새로 뜨면 한 번 알립니다. 교체는 FM에서 직접 해 주세요.' },
    card:   { title:'우리 선수 카드', subject:'우리 팀 · 경고와 퇴장', unit:'', op:'', lo:1, hi:1, step:1, n:1, where:'toast', fixed:'경고·퇴장마다',
      help:'우리 선수가 경고나 퇴장을 받을 때마다 이름과 함께 알립니다. 경고를 받은 선수는 한 장 더 받으면 퇴장이라고 덧붙입니다.' }
  };
  const ids = Object.keys(specs);
  const fmt = (k,v) => k === 'xg' ? v.toFixed(2) : String(v);
  const valid = (k,n) => Number.isFinite(n) && n>=specs[k].lo && n<=specs[k].hi &&
    (k === 'xg' ? Math.abs(n*100-Math.round(n*100))<1e-7 : Number.isInteger(n));
  function decode(raw) {
    const x = raw === null ? {} : JSON.parse(raw);
    if (!x || typeof x!=='object' || Array.isArray(x) || Object.keys(x).some(k=>!ids.includes(k))) throw Error();
    const rules = {};
    for (const k of ids) {
      const a = specs[k], v = k in x ? x[k] : {on:false,n:a.n,where:a.where};
      if (!v || Object.keys(v).length!==3 || typeof v.on!=='boolean' || !valid(k,v.n) || !['caption','toast'].includes(v.where)) throw Error();
      rules[k] = {on:v.on,n:v.n,where:v.where};
    }
    return rules;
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
    const tabs = ids.map((k,i)=>'<div class="aa-tab"><button type="button" data-item="'+k+'"><b>'+specs[k].title+
      '</b><small></small></button><input type="checkbox" role="switch" aria-label="'+specs[k].title+' 사용" data-allow="'+k+'"></div>').join('');
    el.innerHTML=`
      <header><div><small>설정　/　경기 중</small><h2 id="aa-title">조건 알림</h2></div><strong class="aa-club"></strong>
        <button type="button" data-close>닫기</button></header>
      <div class="aa-cols">
        <section><h3>내 알림 <small data-total></small></h3>${tabs}
          <p class="aa-fine">선택한 세이브에서만 사용합니다. 꺼진 조건은 판정하지 않습니다.</p>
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
    function draw(change) {
      const r=cfg[key], a=specs[key], count=ids.filter(k=>cfg[k].on).length;
      t('[data-total]',count+'개 켬');
      ids.forEach(k=>{
        const b=q('[data-item="'+k+'"]'), def=specs[k], item=cfg[k];
        b.setAttribute('aria-pressed',String(key===k));
        b.querySelector('small').textContent=def.fixed?def.fixed:valid(k,item.n)?(k==='xg'?'10분간 +':'')+fmt(k,item.n)+def.unit+' '+def.op:'기준 확인 필요';
        q('[data-allow="'+k+'"]').checked=item.on;
      });
      t('[data-name]',a.title); t('.aa-subject',a.subject); t('[data-unit]',a.unit); t('[data-op]',a.op);
      el.classList.toggle('aa-fixed',!!a.fixed);
      t('[data-limit]',a.fixed?'':a.lo+' ~ '+a.hi+' '+a.unit+(key==='xg'?'  ·  소수 둘째 자리까지':'  ·  정수'));
      if(change){number.min=a.lo; number.max=a.hi;number.step=a.step;number.value=valid(key,r.n)?fmt(key,r.n):'';}
      el.querySelectorAll('[data-dest]').forEach(b=>b.setAttribute('aria-pressed',String(r.where===b.dataset.dest)));
      t('[data-explain]',a.help);
      const error=ids.find(k=>!valid(k,cfg[k].n)), ok=valid(key,r.n);
      number.setAttribute('aria-invalid',String(!ok));
      q('[data-save-alerts]').disabled=blocked||!!error;
      const quiet=ids.some(k=>cfg[k].on && (cfg[k].where==='caption'?!api.caption():!api.toast()));
      status(blocked?'설정을 읽지 못해 저장을 중지했습니다. 기존 값은 유지됩니다.':
        error?specs[error].title+' 기준을 허용 범위에 맞춰 주세요.':quiet?'꺼져 있거나 제한된 표시 위치가 있습니다. 표시 설정은 자동으로 바뀌지 않습니다.':
        'FM 읽기 전용  ·  데이터가 없거나 다시 보기 중이면 알리지 않습니다.');
      t('[data-mode]',dest(r.where)+'  /  '+(r.on?'사용 중':'꺼짐 · 예시만 표시'));
      const v=r.n, n=key==='cond'?Math.max(0,v-2):v, unit=a.unit, x=key==='xg';
      t('[data-result]',!ok?'기준을 확인해 주세요.':key==='inj'?'부상: 8번 J. Smith':key==='card'?'경고: 8번 J. Smith · 한 장 더면 퇴장':key==='cond'?'8번 J. Smith 체력 '+n+'%':x?'최근 10분 상대 xG +'+fmt(key,n):'이번 경기 우리 팀 경고 누적 '+n+'장');
      const steps=q('.aa-steps');steps.replaceChildren();
      if(ok && !a.fixed) {
        const vals=key==='cond'?[v,n,Math.max(0,n-1)]:x?[v-.01,v,v+.02]:[v-1,v,v];
        vals.forEach((y,i)=>{
          const row=doc.createElement('div');
          for(const word of [(67+i)+'분',(x?'+':'')+fmt(key,y)+unit,['대기','한 번 표시','반복 안 함'][i]]) {
            const cell=doc.createElement('span');cell.textContent=word;row.appendChild(cell);
          }
          steps.appendChild(row);
        });
      }
      t('[data-note]',a.fixed?'경기가 시작된 뒤 새로 생긴 것만 알립니다. 다시 보기 중이면 끝난 뒤 알립니다.':key==='cond'?'기준보다 낮아지는 순간 한 번 알립니다. 여러 명이면 한 줄에 모아 표시합니다.':
        x?'각 시점의 직전 10분 증가량을 비교합니다. 기록이 끊기면 새로 채울 때까지 기다립니다.':'팀 경고 수가 처음 기준에 도달할 때 한 번 알립니다.');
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
        if (blocked || !api.current()) return status('세이브가 바뀌었습니다. 다시 열어 주세요.');
        if (ids.some(k=>!valid(k,cfg[k].n))) return;
        try {
          if (localStorage.getItem(api.key)!==raw) return status('다른 창에서 바뀐 설정입니다. 다시 열어 주세요.');
          localStorage.setItem(api.key,JSON.stringify(cfg));
        } catch (_) { return status('저장할 수 없습니다. 저장 공간을 확인해 주세요.'); }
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
