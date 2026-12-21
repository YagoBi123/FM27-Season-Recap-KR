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
  function contracts(root,d) {
    const box = root.querySelector('.contract642');
    if (!box || box.hasAttribute('data-ordered')) return;
    box.dataset.ordered = '1';
    const dates = new Map();
    for (const p of d?.squad || []) {
      if (p.id != null) dates.set('id:'+p.id,p.contract || '9999');
      dates.set('name:'+p.name,p.contract || '9999');
    }
    const expiry = row => dates.get('id:'+row.dataset.puid) || dates.get('name:'+row.dataset.pid) || '9999';
    const page = box.querySelector('.decide');
    if (page) {
      const rows = Array.from(page.querySelectorAll('.dc-row'));
      rows.sort((a,b)=>nameOrder.compare(expiry(a),expiry(b)));
      for (const row of rows) page.append(row);
    }
    const timeline = Array.from(box.querySelectorAll('.tl'));
    const counts = timeline.map(el=>el.querySelectorAll('.chip').length);
    const peak = Math.max(1,...counts);
    timeline.forEach((el,i)=>el.style.setProperty('--share',100*counts[i]/peak+'%'));
  }
  function render(view,d) {
    const root = document.getElementById('view-'+view);
    if (!root) return;
    if (view === 'desk') contracts(root,d);
    if ((view === 'youth' || view === 'desk') && !root._tables642) {
      root._tables642 = new MutationObserver(()=>{ if (view === 'desk') contracts(root,Y.state.data); prepare(root); });
      root._tables642.observe(root, {childList:true});
    }
    prepare(root);
  }
  const drawer = document.getElementById('drawerCard');
  if (drawer) new MutationObserver(()=>prepare(drawer)).observe(drawer,{childList:true});

  const roles={GK:'골키퍼',D:'수비수',WB:'윙백',DM:'수비형 미드필더',M:'미드필더',AM:'공격형 미드필더',ST:'공격수'};
  const side={R:'오른쪽',L:'왼쪽',C:'중앙'};
  function position(raw) {
    return String(Y.fm642(raw)||'').split(/,\s*/).map(text=>{
      const m=text.match(/^([A-Z/]+)(?:\s*\(([RLC]+)\))?$/);
      if (!m) return text;
      const parts=m[1].split('/');
      if (!parts.every(k=>Object.hasOwn(roles,k))) return text;
      const where=[...m[2]||''].map(k=>side[k]).join('·');
      return (where?where+' ':'')+parts.map(k=>roles[k]).join(' / ');
    }).join(', ');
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
  Y.mods.sq642 = {render,sort,position,season,wages};
})();
