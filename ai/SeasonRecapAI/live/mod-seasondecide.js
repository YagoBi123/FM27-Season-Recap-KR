/* Season recap. Rank absolute changes in league points, independently of player grades. */
(function () {
  'use strict';
  const Y = window.YG;
  Y.mods.seasondecide = function (H) {
    const { esc: E, state } = H;
    function source(S) {
      const d = state.data;
      if (!S?._rvArchived) return d || S;
      if (!S.club || !S.season || (d?.career && S.career && d.career !== S.career)) return null;
      // An end-of-season snapshot can be later than the game we just loaded.
      const gameDate = [d?.gameDate, S.gameDate].filter(Boolean).sort()[0];
      return { ...S, gameDate, career: S.career || d?.career };
    }
    function page(S, look) {
      const D = source(S);
      const events = D ? Y.mods.decide.read(D, S.season).events : [];
      const ready = events.filter(e => e.ready).sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
      const rest = events.filter(e => !e.ready);
      const canOpen = D && D.club === state.data?.club && !state.rvShot;
      const link = e => canOpen ? '<button type="button" data-sd-open="' + E(e.id) + '" aria-label="' + E(e.title) + ' 앞뒤 기록 보기">' + E(e.title) + '</button>' : E(e.title);
      const stamp = e => '<time>' + (+String(e.date).slice(5, 7) + '월 ' + +String(e.date).slice(8, 10) + '일') + '</time>';
      const num = n => n.toFixed(2);
      function rail(e) {
        const a = e.a.ppg, b = e.b.ppg, pos = n => (n * 100 / 3).toFixed(3) + '%';
        return '<div class="sd-rail"><b>앞 ' + num(a) + '</b><div aria-hidden="true" style="--p:' + pos(a) + ';--q:' + pos(b)
          + '"><i></i></div><b>뒤 ' + num(b) + '</b></div>';
      }
      function entry(e) {
        const span = e.others.length ? '다른 결정 ' + e.others.length + '건이 겹쳐요' : '겹친 결정이 없어요';
        return '<li><div>' + stamp(e) + '<h2>' + link(e) + '</h2></div>' + rail(e)
          + '<div><p>' + E(e.sentence) + '</p><div class="sd-facts">홈 경기 ' + E(e.a.home) + '번에서 ' + E(e.b.home) + '번 · ' + span + '</div></div></li>';
      }
      function unknown(e) {
        // A short sample can show raw means, never a direction or a ranking.
        const pair = e.delta == null ? '' : '<p>각 ' + E(e.a.n) + '경기 · 앞 ' + num(e.a.ppg) + '점 · 뒤 ' + num(e.b.ppg) + '점</p>';
        return '<li>' + stamp(e) + '<h2>' + link(e) + '</h2><p>' + E(e.reason) + '</p>' + pair + '</li>';
      }
      const count = Math.min(5, ready.length);
      const desc = count ? '앞뒤로 리그 ' + E(ready[0].a.n) + '경기씩 살펴보고 경기당 승점 차이가 큰 순서로 모았어요.' : '리그에서 결정 전과 그 뒤에 치른 경기를 같은 수로 맞춰 봐요.';
      const head = '<div class="sd-top"><div><p>' + E([S.season, S.club, S.division].filter(Boolean).join(' · ')) + '</p><h1>결정 전후의 승점</h1></div>'
        + '<div><p>' + desc + '</p>' + (count ? '<div class="sd-legend"><i></i>결정 전<i></i>그 뒤에 <span>0점부터 3점까지</span><b>' + (count === ready.length ? '비교한 결정 ' : ready.length + '건 중 ') + count + '건</b></div>' : '') + '</div></div>';
      const body = count ? '<ol class="sd-list">' + ready.slice(0, count).map(entry).join('') + '</ol>' : '';
      const partial = rest.length ? '<h2 class="sd-title">아직 비교하기 어려워요 · ' + rest.length + '건</h2><ul class="sd-short">' + rest.map(unknown).join('') + '</ul>' : '';
      const empty = !events.length ? '<p class="sd-empty">이 시즌의 기록에서 날짜와 출전 내역을 확인할 수 있는 결정이 없어요.</p>' : '';
      return '<article class="sd-report' + (/^(clean|note|tile|rise)$/.test(look) ? ' sd-light' : '') + '" data-sd-season="' + E(S.season) + '">' + head + body + partial + empty + '</article>';
    }
    function run(v) {
      const root = v.querySelector('.sd-report');
      if (!root || !root.querySelector('button')) return;
      root.onclick = ev => {
        const b = ev.target.closest('button[data-sd-open]');
        if (b) Y.mods.decide.open(root.dataset.sdSeason, b.dataset.sdOpen);
      };
    }
    return { page, run, css: H.sum.css('sd-any') + CSS };
  };

  const CSS = `
body.da-open.sd-any,body.sd-any :is(.ss-nav,.ss-end).ss-now{--y-bg:var(--bg,#111719);--y-ink:var(--ink,#eaf1f2);--y-sub:var(--muted,#abb6bd);--y-card:var(--panel,#1a2325);--y-ln:var(--line,#394346);--y-tint:var(--soft,#253034);--y-ac:var(--acc,#89d5ce);--y-link:var(--ink,#eaf1f2);--y-on:var(--bg,#111719);--y-rad:9px}
#view-review:has(>.sd-report)>nav:has(.ch){zoom:1;width:100%;height:auto;min-height:74px;padding-block:10px;flex-wrap:wrap;row-gap:8px}
#view-review:has(>.sd-report)>nav .ch{flex-wrap:wrap;min-width:0}
#view-review:has(>.sd-report)>nav .ch button{font-size:clamp(14px,1vw,17px);padding-inline:clamp(7px,.6vw,12px)!important}
@media(max-width:1580px){
  #view-review:has(>.sd-report)>nav:has(.ch){display:flex}
  #view-review:has(>.sd-report)>nav .ch{order:3;width:100%;justify-content:center}
  #view-review:has(>.sd-report)>nav .da-tools{margin-left:auto}
}
#view-review .sd-report{--sd-bg:var(--y-card,#121a20);--sd-txt:var(--y-ink,#f0f5fa);--sd-sub:var(--y-sub,#b5c1ca);--sd-pt:var(--y-link,#7fe1d0);--sd-rule:var(--y-ln,#394550);--sd-grey:var(--y-sub,#abb3bc);
  color:var(--sd-txt);background:var(--sd-bg);box-sizing:border-box;max-width:1780px;margin:14px auto 24px;padding:clamp(22px,2.4vw,48px);border-radius:20px;
  font:500 clamp(16px,1.04vw,20px)/1.55 YgLatin,"Pretendard Variable","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}
html[data-theme="light"] #view-review .sd-report,#view-review .sd-report.sd-light{--sd-bg:var(--y-card,#f6f8f9);--sd-txt:var(--y-ink,#152a30);--sd-sub:var(--y-sub,#465e66);--sd-pt:var(--y-link,#006f63);--sd-rule:var(--y-ln,#ccd9de);--sd-grey:var(--y-sub,#57636e)}
#view-review .sd-report *{box-sizing:border-box;min-width:0}
#view-review .sd-report :is(h1,h2,p,ul,ol,li){margin:0;padding:0;list-style:none;color:inherit;font:inherit}
#view-review .sd-report h1{font-size:clamp(30px,2.8vw,52px);font-weight:850;line-height:1.25;letter-spacing:-.055em}
#view-review .sd-report h2{font-size:1.18em;font-weight:750;line-height:1.4}
#view-review .sd-report button{display:block;width:100%;height:auto;min-height:0;font:inherit;color:inherit;background:none;border:0;box-shadow:none;padding:0;white-space:normal;text-align:left;word-break:inherit;overflow-wrap:anywhere;cursor:pointer}
#view-review .sd-report button:is(:hover,:focus-visible){color:var(--sd-pt);text-decoration:underline;text-underline-offset:4px}
#view-review .sd-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:14px;padding-bottom:1.4em;border-bottom:2px solid var(--sd-pt)}
#view-review .sd-top>div:first-child{flex:1 1 380px}
#view-review .sd-top>div:first-child p{color:var(--sd-pt);font-weight:750;margin-bottom:6px}
#view-review .sd-legend,#view-review .sd-facts,#view-review .sd-report time{color:var(--sd-sub);font-size:max(14px,.9em)}
#view-review .sd-legend{display:flex;align-items:center;gap:8px;margin-top:8px}
#view-review .sd-legend span{margin-left:10px}
#view-review .sd-legend b{margin-left:auto}
#view-review .sd-facts{margin-top:3px}
#view-review .sd-report .sd-list>li{display:grid;grid-template-columns:minmax(190px,1fr) minmax(260px,1.24fr) minmax(270px,1.45fr);gap:clamp(20px,2.6vw,52px);align-items:center;padding:1.15em 0;border-bottom:1px solid var(--sd-rule)}
#view-review .sd-rail{display:flex;align-items:center;gap:18px;white-space:nowrap;font-size:1.05em}
#view-review .sd-rail>b:last-child{color:var(--sd-pt)}
#view-review .sd-rail>div{flex:1;background:var(--sd-rule);height:3px;position:relative}
#view-review .sd-rail i{position:absolute;inset-block:0;left:min(var(--p),var(--q));right:calc(100% - max(var(--p),var(--q)));background:var(--sd-pt)}
#view-review .sd-legend i,#view-review .sd-rail>div::before,#view-review .sd-rail>div::after{content:"";box-sizing:border-box;display:block;width:15px;height:15px;border-radius:50%;border:2px solid var(--sd-txt);background:var(--sd-bg);z-index:1}
#view-review .sd-rail>div::before,#view-review .sd-rail>div::after{position:absolute;left:var(--p);top:50%;transform:translate(-50%,-50%)}
#view-review .sd-legend i+i,#view-review .sd-rail>div::after{left:var(--q);border:none;background:var(--sd-pt);width:10px;height:10px}
#view-review .sd-legend i+i{margin-left:12px}
#view-review .sd-report h2.sd-title{color:var(--sd-grey);font-size:1em;margin:1.45em 0 .8em}
#view-review .sd-report .sd-short{color:var(--sd-grey);display:grid;gap:.8em;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}
#view-review .sd-report .sd-short li{background:color-mix(in srgb,var(--sd-grey) 8%,transparent);padding:16px 20px;border-radius:12px;font-size:max(15px,.9em)}
#view-review .sd-report .sd-short :is(time,h2){color:inherit}
#view-review .sd-report .sd-short h2{margin:2px 0 6px}
#view-review .sd-report p.sd-empty{padding:4em 1em;text-align:center;color:var(--sd-sub)}
@media(max-width:970px){#view-review .sd-report .sd-list>li{grid-template-columns:1fr 1fr;gap:10px 24px}#view-review .sd-list>li>div:last-child{grid-column:1/-1}}
@media(max-width:640px){#view-review .sd-report .sd-list>li{grid-template-columns:1fr}#view-review .sd-legend{flex-wrap:wrap}}
`;
})();
