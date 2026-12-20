// Desktop tables and legacy overlays. Sort only rows inside their original body/group.
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.sq642) return;
  const defaults = new WeakMap();
  const nameOrder = new Intl.Collator('ko', {numeric:true, sensitivity:'base'});
  const skip = '[data-k],[data-sk],[data-own-sort],[data-nosort]';
  const noClick = 'button,input,select,a,textarea,[data-own-sort],[data-nosort]';
  const units = {조:1e12, 억:1e8, 만:1e4, 천:1e3, K:1e3, M:1e6, B:1e9};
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
    if (/^(?:선수|팀|구단|이름|선수명)$/.test(label))
      return direct ?? cell.querySelector('.player b,.who b,b')?.textContent ?? cell.closest('tr')?.dataset.pid ?? text;
    const date = text.match(/^(\d{4})[./년-]\s*(\d{1,2})[./월-]\s*(\d{1,2})/);
    if (date) return +date[1]*1e4 + +date[2]*100 + +date[3];
    const n = text.replace(/[,₩£€$]/g,'').replace(/−/g,'-').trim();
    const number = n.match(/^([+-]?\d+(?:\.\d+)?)\s*([조억만천KMB])?/i);
    if (number) {
      if (number[2]) {
        let sum = 0;
        for (const part of n.matchAll(/(\d+(?:\.\d+)?)\s*([조억만천KMB])/gi)) sum += +part[1] * units[part[2].toUpperCase()];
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
    const old = defaults.get(table);
    const step = mode || (old?.th === th ? (old.step + 1)%3 : 1);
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
    if (role) {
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
    if (old?.th) old.th.removeAttribute('aria-sort');
    th.classList.add('order642');
    if (step) th.setAttribute('aria-sort',rising ? 'ascending' : 'descending');
    defaults.set(table,{baseline,th,step});
    if (table.matches('.ytable')) youthOrder = step && {col,step};
  }
  let youthOrder;
  function activate(e) {
    if (e.type === 'keydown' && !['Enter',' '].includes(e.key)) return;
    const th = e.target.closest?.('th,[role=columnheader]');
    if (!eligible(th) || e.target.closest(noClick)) return;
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
    const table = el.querySelector('table.ytable');
    if (youthOrder && table?.tHead && !defaults.has(table)) sort(table.tHead.rows[0].cells[youthOrder.col], youthOrder.step);
  }
  function contracts(root,d) {
    const box = root.querySelector('.contract642');
    if (!box || box.hasAttribute('data-ordered')) return;
    box.dataset.ordered = '1';
    const dates = new Map((d?.squad || []).map(p=>[p.name,p.contract || '9999']));
    const page = box.querySelector('.decide');
    if (page) {
      const rows = Array.from(page.querySelectorAll('.dc-row'));
      rows.sort((a,b)=>nameOrder.compare(dates.get(a.dataset.pid)||'9999',dates.get(b.dataset.pid)||'9999'));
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
      root._tables642 = new MutationObserver(()=>{ if (view === 'desk') contracts(root,Y.state.data); else prepare(root); });
      root._tables642.observe(root, {childList:true});
    }
    prepare(root);
  }
  Y.mods.sq642 = {render,sort};
})();
