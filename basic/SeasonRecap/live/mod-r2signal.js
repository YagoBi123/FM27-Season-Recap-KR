/* One passive line in the existing overlay. No extra window, clock or sound. */
(function(Y){
  'use strict';
  if (!Y || Y.mods.r2signal) return;
  function chip(d) {
    const m=d?.liveMatch?.match;
    if (!m?.live || d.archive || d.preview || /^(true|1)$/i.test(m.replay)) return '';
    let msg='';
    if (m.done) {
      const ft=JSON.parse(localStorage.getItem('yagobi.r2cup'));
      if (!ft || ft.key!==JSON.stringify([d.career,d.club,d.season,m.date,m.home,m.away,m.comp])) return '';
      const age=Date.now()-ft.at;
      if (!(age>=0 && age<12000)) return '';
      msg=ft.message;
    } else {
      if (!Y.mods.r2watch) { Y.loadMod('r2watch'); return ''; }
      msg=Y.mods.r2watch.tick(d);
    }
    return msg?'<div data-r2chip style="pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-left:4px solid #ffca56;border-radius:9px;background:#19171c;color:#ffe095;font:700 14px/1.5 Malgun Gothic,sans-serif;padding:6px 10px">'+Y.esc(msg)+'</div>':'';
  }
  Y.mods.r2signal={chip};
})(window.YG);
