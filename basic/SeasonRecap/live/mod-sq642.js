// Desktop tables and legacy overlays. Sort only rows inside their original body/group.
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.sq642) return;
  const defaults = new WeakMap();
  const nameOrder = new Intl.Collator('ko', {numeric:true, sensitivity:'base'});
  const skip = '[data-k],[data-sk],[data-own-sort],[data-nosort]';
  const noClick = 'button,input,select,a,textarea,[data-own-sort],[data-nosort]';
  const units = {조:1e12, 억:1e8, 천만:1e7, 백만:1e6, 십만:1e5, 만:1e4, 천:1e3, K:1e3, M:1e6, B:1e9};
  function read(cell, label) {
    if (!cell) return null;
    if (cell.matches('[role=rowheader]')) return cell.querySelector('button')?.textContent || null;
    const direct = cell.dataset.sort ?? cell.dataset.value;
    const text = (direct ?? cell.textContent).trim().replace(/\s+/g, ' ');
    if (/^(?:[-−–—·…?]*|없음|정보 없음|N\/?A)$/i.test(text)) return null;
    if (/^(?:자리|포지션|위치|POS)$/i.test(label)) return Y.fmRank642(text);
    if (cell.querySelector('.ygrade') || label === '등급') {
      const grade = 'SABCD'.indexOf(text[0]);
      if (grade >= 0) return (5-grade)*10 + (text.includes('+') ? 1 : text.includes('-') ? -1 : 0);
    }
    if (/^(?:등번호\s+선수|선수|팀|구단|이름|선수명)$/.test(label))
      return direct ?? cell.closest('tr')?.dataset.pid ?? cell.querySelector('.player b,.who b,b')?.textContent ?? text;
    const date = text.match(/^(\d{4})[./년-]\s*(\d{1,2})[./월-]\s*(\d{1,2})/);
    if (date) return +date[1]*1e4 + +date[2]*100 + +date[3];
    const n = text.replace(/[,₩£€$]/g,'').replace(/−/g,'-').trim();
    const number = n.match(/^([+-]?\d+(?:\.\d+)?)\s*([천백십]만|[조억만천KMB])?/i);
    if (number) {
      if (number[2]) {
        let sum = 0;
        for (const part of n.matchAll(/(\d+(?:\.\d+)?)\s*([천백십]만|[조억만천KMB])/gi)) sum += +part[1] * units[part[2].toUpperCase()];
        return n[0] === '-' ? -sum : sum;
      }
      return +number[1];
    }
    return text;
  }
  function eligible(th) {
    if (th?.matches('.yu5-fhead [role=columnheader]')) return true;
    return th && th.tagName === 'TH' && !th.matches(skip) && !th.closest(noClick) &&
      !th.querySelector(noClick) && th.colSpan === 1 && th.textContent.trim() &&
      th.closest('table') && (th.closest('thead') || th.parentElement.rowIndex === 0);
  }
  function sort(th, mode) {
    if (!eligible(th)) return;
    const table = th.closest('table,[role=table]');
    const role = table.matches('[role=table]');
    const col = role ? Array.from(th.parentElement.children).indexOf(th) : th.cellIndex, label = th.textContent.replace(/[▼▲↓↑]/g,'').trim();
    const pair = !role && table.closest('[data-sort-pair]');
    const siblings = pair && Array.from(pair.querySelectorAll('table'));
    const headers = pair ? siblings.map(t=>t.tHead?.rows[0]?.cells[col]).filter(Boolean) : [th];
    const old = defaults.get(pair || table);
    const step = mode || (old?.headers.includes(th) ? (old.step + 1)%3 : 1);
    const rising = /^(?:자리|포지션|위치|POS|등번호\s+선수|선수|팀|구단|이름|선수명)$/i.test(label) ? step === 1 : step === 2;
    const position = /^(?:자리|포지션|위치|POS)$/i.test(label);
    const baseline = old?.baseline || new WeakMap();
    const compare = (a,b) => {
      if (!step) return a.i-b.i;
      if (position && a.v != null && b.v != null && (a.v>=98 || b.v>=98)) return a.v-b.v || a.i-b.i;
      const diff = a.v == null || b.v == null ? Number(a.v == null) - Number(b.v == null) :
        (rising ? 1 : -1) * (typeof a.v === 'number' && typeof b.v === 'number' ? a.v-b.v : nameOrder.compare(a.v,b.v));
      return diff || a.i-b.i;
    };
    if (pair) {
      // Split roster is one sequence. Preserve each column's row count and pinned totals.
      const all = [];
      const halves = siblings.map(t=>{
        const body = t.tBodies[0];
        const rows = Array.from(body.rows);
        const end = rows.findIndex(r=>r.matches('.total,.sum,[data-fixed]') || r.querySelector('th,td[colspan]'));
        const size = end < 0 ? rows.length : end;
        for (const row of rows.slice(0,size)) {
          if (!baseline.has(row)) baseline.set(row,all.length);
          all.push({row,i:baseline.get(row),v:read(row.cells[col],label)});
        }
        return {body,size,anchor:rows[size] || null};
      });
      all.sort(compare);
      let i = 0;
      for (const {body,size,anchor} of halves) {
        const frag = document.createDocumentFragment();
        for (let j = 0; j < size; j++) frag.append(all[i++].row);
        body.insertBefore(frag,anchor);
      }
    } else if (role) {
      // Form rows 17+ belong to a collapsible group. Keep the summary pinned.
      const more = table.querySelector('[role=rowgroup]');
      const group = Array.from(table.querySelectorAll('.yu5-frow:not(.yu5-fhead,.yu5-fsum)')).map((row,i)=>{
        if (!baseline.has(row)) baseline.set(row,i);
        return {row,i:baseline.get(row),v:read(row.children[col],label)};
      }).sort(compare);
      group.forEach(({row},i)=>{
        if (more && i>=16) more.append(row);
        else table.insertBefore(row,more||table.querySelector('.yu5-fsum'));
      });
    } else for (const body of table.tBodies) {
      const rows = Array.from(body.rows);
      let group = [];
      function flush(anchor) {
        if (group.length > 1) {
          const sorted = group.slice().sort(compare);
          if (sorted.some((entry,i)=>entry!==group[i])) {
            const frag = document.createDocumentFragment();
            for (const entry of sorted) frag.append(entry.row);
            body.insertBefore(frag, anchor);
          }
        }
        group = [];
      }
      rows.forEach((row,i)=>{
        if (!baseline.has(row)) baseline.set(row,i);
        if (row.matches('.total,.sum,[data-fixed]') || row.querySelector('th,td[colspan],td[rowspan]') ||
          /^(?:합계|총계|평균|소계|total)$/i.test(row.cells[0]?.textContent.trim())) return flush(row);
        group.push({row,i:baseline.get(row),v:read(row.cells[col],label)});
      });
      flush(null);
    }
    for (const h of old?.headers || []) h.removeAttribute('aria-sort');
    for (const h of headers) {
      h.classList.add('order642');
      if (step) h.setAttribute('aria-sort',rising ? 'ascending' : 'descending');
    }
    defaults.set(pair || table,{baseline,headers,step});
    if (table.matches('.yroster table.ytable')) youthOrder = step && {col,step};
  }
  let youthOrder;
  function activate(e) {
    if (e.type === 'keydown' && !['Enter',' '].includes(e.key)) return;
    const th = e.target.closest?.('th,[role=columnheader]');
    if (e.type === 'keydown' && th?.matches('#view-squad table.squad th[data-k]')) {
      e.preventDefault();
      if (e.repeat) return;
      const col = th.cellIndex;
      th.click();
      document.querySelector('#view-squad table.squad')?.tHead?.rows[0]?.cells[col]?.focus({preventScroll:true});
      return;
    }
    if (!eligible(th) || e.target.closest(noClick) || e.repeat) return;
    e.preventDefault();
    sort(th);
  }
  document.addEventListener('click',activate,true);
  document.addEventListener('keydown',activate,true);
  function prepare(el) {
    for (const th of el.querySelectorAll('th,[role=columnheader]')) {
      if (!eligible(th)) continue;
      if (th.tabIndex < 0) th.tabIndex = 0;
      th.classList.add('order642');
    }
    const table = el.querySelector('.yroster table.ytable');
    if (youthOrder && table?.tHead && !defaults.has(table)) sort(table.tHead.rows[0].cells[youthOrder.col], youthOrder.step);
  }
  function render(view,d) {
    const root = document.getElementById('view-'+view);
    if (!root) return;
    if ((view === 'youth' || view === 'desk') && !root._tables642) {
      root._tables642 = new MutationObserver(()=>{ prepare(root); });
      root._tables642.observe(root, {childList:true});
    }
    prepare(root);
  }
  const drawer = document.getElementById('drawerCard');
  if (drawer) new MutationObserver(()=>prepare(drawer)).observe(drawer,{childList:true});

  // Keep the same static squad wall. Reset the panels below it if any panel
  // changed since we painted it, including an expanded dressing room.
  function replaceTail(after, html) {
    const rendered=()=>{
      let out='';
      for (let n=after.nextSibling;n;n=n.nextSibling) out+=n.outerHTML??n.textContent;
      return out;
    };
    if (after._tail===html && after._dom===rendered()) return;
    while (after.nextSibling) after.nextSibling.remove();
    after.insertAdjacentHTML('afterend',html);
    after._tail=html;
    after._dom=rendered();
  }
  function overview(view, top, tail) {
    view.querySelector(':scope > #v6fmt')?.remove();
    const first=view.firstElementChild, wall=view.querySelector(':scope > .sqw');
    if (wall && wall._top===top && wall._head===first) replaceTail(wall,tail);
    else {
      view.innerHTML=top+tail;
      const fresh=view.querySelector(':scope > .sqw');
      if (fresh) { fresh._top=top; fresh._head=view.firstElementChild; }
    }
    return true;
  }
  // Reorder connected rows so Chromium can retain their layout and decoded faces.
  // The caller compares each rendered row and drops the old node on any change.
  function relist(view, entries, tools, off, head, empty, tail) {
    // rooms inserts its own FM card before the toolbar. As on a full repaint,
    // remove that copy and let rooms supply its current card on the next draw.
    view.querySelector(':scope > #v6fmt')?.remove();
    const bar=view.firstElementChild, wrap=bar?.nextElementSibling;
    if (!bar?.matches('.toolbar') || !wrap?.matches('.squad-wrap')) return false;
    const table=wrap.firstElementChild, body=table?.tBodies?.[0];
    if (!table?.tHead || !body) return false;
    bar.outerHTML=tools;
    if (table.className!=='squad'+off) table.className='squad'+off;
    table.tHead.innerHTML=head;
    const rows=Array.from(body.rows), order=new Map(rows.map((row,i)=>[row,i]));
    const keep=new Set(entries.map(m=>m.row));
    for (const row of rows) if (!keep.has(row)) row.remove();

    // A longest increasing subsequence of old row positions can stay put.
    // Walk the new order backwards, using those rows as insertion anchors.
    const tops=[], prior=[];
    entries.forEach(({row},i)=>{
      const pos=order.get(row);
      if (pos==null) return;
      let lo=0, hi=tops.length;
      while (lo<hi) {
        const mid=(lo+hi)>>1;
        if (order.get(entries[tops[mid]].row)<pos) lo=mid+1;
        else hi=mid;
      }
      prior[i]=tops[lo-1]; tops[lo]=i;
    });
    let fixed=tops[tops.length-1], next=null;
    for (let i=entries.length-1;i>=0;i--) {
      const m=entries[i];
      if (i===fixed) fixed=prior[i];
      else if (!m.row) {
        const temp=document.createElement('tbody');
        temp.innerHTML=m.html;
        m.row=body.insertBefore(temp.firstChild,next);
      } else if (m.row.parentNode===body && body.moveBefore) body.moveBefore(m.row,next);
      else body.insertBefore(m.row,next);
      next=m.row;
    }
    if (!entries.length) body.innerHTML=empty;
    replaceTail(wrap,tail);
    return true;
  }
  function season(d,q) {
    const key=[d.career,d.club,d.season].join('|');
    if (q.lastKey!==key || d.status?.played>0) { q.lastKey=key; q.previous=false; }
    if (d.seasonComplete || (d.status?.played??(/^(preseason|pre)$/.test(d.phase)?0:1))!==0) return;
    const prev={tools:'<button type="button" data-sq-season aria-pressed="'+!!q.previous+'" class="ghost">'+(q.previous?'이번 시즌 보기':'지난 시즌 보기')+'</button>'};
    if (!q.previous) return prev;
    const year=parseInt(d.season,10)-1;
    const snaps=Y.loadJson(Y.careerKey(d,'rvsnaps'),[]);
    const snap=Array.isArray(snaps) && snaps.find(x=>x?.club===d.club && parseInt(x.season,10)===year && x.d?.club===d.club && x.d.season===x.season && x.d.squad?.length);
    const stats=['apps','goals','assists','rating','minutes','starts'];
    const data=new Map(), names=new Map();
    const add=(p,row)=>{
      if (p.id>0) data.set(String(p.id),row);
      if (p.name) names.set(p.name,names.has(p.name)?null:{id:p.id,row});
    };
    if (snap) {
      for (const p of snap.d.squad) add(p,p);
    } else {
      const past=!d.pastOff && d.past?.club===d.club && d.past;
      for (const p of past?.players||[]) {
        const a=p.s?.find(v=>v[1]===year);
        if (a) add(p,{apps:a[2],goals:a[3],assists:a[4],rating:a[5]});
      }
      prev.noStarts=true;
      if (q.filter==='regular') q.filter='all';
    }
    const lookup=p=>{
      const item=names.get(p.name);
      return data.get(String(p.id)) || (item && !(p.id>0 && item.id>0) && d.squad.filter(x=>x.name===p.name).length===1 ? item.row : null);
    };
    const count=(d.squad||[]).filter(lookup).length;
    prev.apply=p=>{
      const old=lookup(p);
      for (const k of stats) p[k]=old?.[k]??null;
    };
    prev.note='<span class="hint"><b>지난 시즌</b> · 현재 명단 중 '+(count?(snap?'시즌 결산':'FM 선수 경력')+'에서 '+count+'명 확인 · 기록이 없는 칸은 –':'확인된 기록이 없어요')+'</span>';
    return prev;
  }
  function wages(d, money) {
    const paid=(d.squad||[]).filter(p=>p.name && p.wage>0).sort((a,b)=>b.wage-a.wage);
    if (!paid.length) return '';
    const {esc}=Y, list=paid.map(p=>'<button type="button" data-pid="'+esc(p.name)+'"><b>'+esc(p.name)+'</b><span>'+esc(p.wageText||money(d,p.wage))+'</span><i style="width:'+Math.round(100*p.wage/paid[0].wage)+'%"></i></button>');
    return '<section class="card"><h3>선수별 주급<small>확인된 '+paid.length+'명 · 주급 높은 순</small></h3><div class="sq-pay">'+list.join('')+'</div></section>';
  }
  // deal-one-v1: 선수단 › 계약. H = the few app.js helpers this page needs.
  const korDay = s => { const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||''); return m ? +m[1]+'년 '+ +m[2]+'월 '+ +m[3]+'일' : '날짜 모름'; };
  function deals(d, H) {
    const {esc}=Y, men=(d.squad||[]).filter(p=>p && p.name && !p.loanedIn), now=Date.parse(d.gameDate);
    if (!men.some(p=>p.contract || H.warn[p.name])) return '<section class="card"><h3>계약</h3><p class="empty">계약 정보를 아직 읽지 못했어요. FM에서 하루를 넘기면 다시 읽어요.</p></section>';
    // The inbox and overdue deals still need attention, but only the squad KPI's
    // actual 0..365 day window belongs in the year bar and its wage share.
    const due=[], year=[], rest=[];
    for (const p of men) {
      const end=Date.parse(p.contract), within=H.cls(p.contract,d.gameDate);
      if (within) year.push(p);
      else if (isFinite(end) && !(end<now)) rest.push(p);
      if (within || end<now || H.warn[p.name]) due.push(p);
    }
    const wage=p=>p.wageShown!==false && +p.wage>0 ? +p.wage : 0, all=men.reduce((n,p)=>n+wage(p),0);
    const share=L=>all && L.every(wage) ? Math.round(100*L.reduce((n,p)=>n+wage(p),0)/all) : null;
    const pool={}, by=(L,key)=>{ const m=new Map(); for (const p of L) { const k=key(p); m.has(k) ? m.get(k).push(p) : m.set(k,[p]); } return m; };
    due.sort((a,b)=>String(a.contract||'9').localeCompare(String(b.contract||'9')) || (b.minutes||0)-(a.minutes||0));
    // one judgement for one man: who is on the selling list below says the same words here
    const sells={};
    try { for (const x of Y.mods.dbuy?.sellRows(d,true).rows||[]) if (x.lab[0]!=='think') sells[x.p.name]=[x.lab[1],x.sig.map(g=>g[1].split(' · ')[0]).join(' · ')]; } catch(e) {}
    const row=p=>{
      const w=H.warn[p.name];
      return '<div class="dc-row" data-pid="'+esc(p.name)+'"'+H.pid(p.id)+'><span class="player">'+H.face(p.id,p.name)+'<span><b>'+esc(p.name)+'</b><em>'+esc([H.pos(p.pos||p.bestPos)||'',p.age?p.age+'세':'',p.apps!=null?p.apps+'경기':''].filter(Boolean).join(' · '))+'</em></span></span>'
        +'<span class="dl-pay">'+(wage(p)?esc(p.wageText||Y.money(p.wage,d)).replace(/ ?p\/w$/,'<small>/주</small>'):'')+'</span>'
        +(!H.live && H.cls(p.contract,d.gameDate) ? Y.modPiece('xai','band',[d,p,pool,'',w]) : '')
        +'<span class="dl-say">'+(sells[p.name]?'<em class="dl-sell">'+esc(sells[p.name][0])+'</em><small>'+esc(sells[p.name][1])+'</small>':'')+(w?'<em class="dl-w">'+(w.no?'FM: 재계약을 거부했어요':'FM: 계약이 끝나면 떠날 생각이에요')+'</em>':'')+(sells[p.name]?'':Y.modPiece('deep','sig',[d,p,!!w]))+'</span></div>';
    };
    const groupsByDate=by(due,p=>p.contract||'');
    const list=Array.from(groupsByDate,([k,L])=>{
      const diff=Date.parse(k)-now, n=Math.ceil(diff/86400000), s=share(L), over=diff<0;
      const tag=!isFinite(n)?'날짜 모름':over?'이미 지났어요':n?'D-'+n:'오늘 끝나요';
      return '<div class="dl-g '+(H.cls(k,d.gameDate)==='exp soon'?'soon':'')+'"><b>'+tag+'</b><span>'+korDay(k)+(over?'까지였어요':'까지')+' · '+L.length+'명'+(s!=null?' · 팀 주급의 '+s+'%':'')+'</span></div>'+L.map(row).join('');
    });
    // the first eight or so stay open, the rest fold: the selling and wage part below stays within reach
    let shown=0, cut=list.length, i=0;
    for (const L of groupsByDate.values()) { i++; shown+=L.length; if (shown>=8) { cut=i; break; } }
    const folded=due.length-shown;
    if (folded<4) cut=list.length;
    const groups=list.slice(0,cut).join('')+(cut<list.length?'<details class="dl-m"><summary>나머지 '+folded+'명 보기</summary>'+list.slice(cut).join('')+'</details>':'');
    // none ends within a year: show the men whose deals end first, so the main column is not an empty box
    const first=due.length?[]:rest.slice().sort((a,b)=>a.contract.localeCompare(b.contract) || (b.minutes||0)-(a.minutes||0)).slice(0,10);
    const soon=Array.from(by(first,p=>p.contract),([k,L])=>'<div class="dl-g next"><b>'+korDay(k)+'</b><span>'+L.length+'명</span></div>'+L.map(row).join('')).join('');
    const years=by(rest.slice().sort((a,b)=>a.contract.localeCompare(b.contract)),p=>p.contract.slice(0,4));
    const sum=(name,L,cls)=>{ const s=share(L), n=Math.round(100*L.length/men.length); return '<div class="dl-y '+cls+'"><b>'+name+'</b><span>'+L.length+'명'+(s!=null?' · 주급 '+s+'%':'')+'</span><i style="--n:'+(s==null?n:s)+'%"></i>'; };
    const later=(due.length?sum('1년 안',year,'now')+'</div>':'')+Array.from(years,([y,L])=>sum(y+'년',L,'')+'<div class="chips">'+L.map(p=>'<button type="button" class="chip fchip" data-pid="'+esc(p.name)+'" title="'+esc(p.name+' · 계약 '+korDay(p.contract)+'까지')+'">'+H.face(p.id,p.name,'face xs')+esc(H.name(p.name))+(p.age?'<em>'+p.age+'</em>':'')+'</button>').join('')+'</div></div>').join('');
    // order-v1 (jacob 01-02): with few contracts the wages fill the space under them; a long list keeps them on the right
    const under=!!H.side && (due.length || first.length)<=5;
    return '<div class="dl">'+(under?'<div class="dl-r">':'')+'<section class="card dc-card"><h3>'+(due.length?'지금 정할 계약':'다음에 끝나는 계약')+'<small>'+(due.length?due.length+'명 · 먼저 끝나는 순':'빠른 순')+'</small></h3>'+(groups?'<div class="dl-l">'+groups+'</div>':'<p class="empty">1년 안에 끝나는 계약이 없어요.'+(soon?' 가장 먼저 끝나는 선수부터 보여 드려요.':'')+'</p>'+(soon?'<div class="dl-l">'+soon+'</div>':''))+'</section>'+(under?H.side+'</div>':'')
      +'<div class="dl-r"><section class="card"><h3>언제 몰려 있나<small>'+(all?'막대는 팀 주급에서 차지하는 몫':'막대는 인원 비중')+'</small></h3>'+later+'</section>'+(under?'':H.side||'')+'</div></div>';
  }
  Y.mods.sq642 = {render,sort,season,wages,deals,relist,overview};
})();
