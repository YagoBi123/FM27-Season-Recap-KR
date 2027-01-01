// Default Match Centre / Next match only. The preview modules still own all calculations and actions.
(function (Y) {
  'use strict';
  const css = `
.mdt {
  --mdt-line:var(--hair,var(--line,rgba(255,255,255,.08)));
  --mdt-panel:var(--panel,#191a1d);
  --mdt-alt:var(--soft,#222326);
  --mdt-fg:var(--ink,#ededed);
  --mdt-dim:var(--muted,#aaa);
  --mdt-acc:var(--acc-t,var(--acc,#efb13f));
  --mdt-good:var(--ok,#79b88e);
  --mdt-bad:var(--bad,#d27365);
  display:block;container-type:inline-size;width:100%;max-width:1860px;min-width:0;margin-inline:auto;
  font:400 13px/1.4 YgLatin,Pretendard,"Malgun Gothic",system-ui,sans-serif;color:var(--mdt-fg);
  font-variant-numeric:tabular-nums lining-nums;overflow-wrap:anywhere;word-break:keep-all;text-align:left;
}
.mdt,.mdt *{box-sizing:border-box}
.mdt :focus-visible{outline:2px solid var(--mdt-acc);outline-offset:2px}
.mdt .mt-row{display:grid;gap:10px;margin-top:10px;grid-template-columns:repeat(2,minmax(0,1fr))}
.mdt .mt-three{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.26fr)}
.mdt .mt-row>*{min-width:0}
.mdt .mt-col{display:flex;flex-direction:column;gap:inherit}.mdt .mt-col>.mt-panel:last-child{flex:1 1 auto}
.mdt .mt-panel{background:var(--mdt-panel);border:1px solid var(--mdt-line);border-radius:5px;min-width:0;padding:10px 12px;display:flex;flex-direction:column}
.mdt .mt-top,.mdt .mt-title,.mdt .mt-foot{display:flex;align-items:center;gap:5px 10px;flex-wrap:wrap;min-width:0}
.mdt .mt-top{margin:0 0 8px;color:var(--mdt-dim);font-size:12px}
.mdt .mt-title{border-left:3px solid var(--acc);padding-left:8px;margin:0 0 8px;line-height:1.4}
.mdt .mt-title b{font-size:15px;font-weight:800;color:var(--mdt-fg)}
.mdt .mt-title small{font-size:11px;margin-left:auto;color:var(--mdt-dim)}
.mdt .mt-key{color:var(--mdt-acc);font-size:11px;text-transform:uppercase;letter-spacing:.1em;font-weight:800}
.mdt .mt-foot{justify-content:space-between;border-top:1px solid var(--mdt-line);padding-top:6px;margin-top:8px;font-size:12px;color:var(--mdt-dim)}
.mdt .mt-hero{padding:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(228px,1.08fr) minmax(0,1fr) minmax(182px,.88fr);align-items:stretch}
.mdt .mt-hero>*{min-width:0;padding:12px 14px}
.mdt .mt-team{display:flex;align-items:center;gap:10px}
.mdt .mt-team>div{min-width:0}
.mdt .mt-team b{display:block;font-size:20px;line-height:1.25;font-weight:800}
.mdt .mt-team small{display:block;color:var(--mdt-dim);font-size:12px;margin-top:4px}
.mdt .mt-away{justify-content:flex-end;text-align:right}
.mdt .mt-team img{object-fit:contain;flex:none;width:42px;height:42px;max-width:42px}
.mdt .mt-mid{text-align:center;border-inline:1px solid var(--mdt-line);display:flex;flex-direction:column;justify-content:center}
.mdt .mt-mid small{font-size:11px;color:var(--mdt-dim)}
.mdt .mt-xg{font-size:22px;font-weight:800;letter-spacing:.025em}
.mdt .mt-xg span{font-size:13px;color:var(--mdt-dim);font-weight:600}
.mdt .mt-bar{display:flex;height:8px;border-radius:2px;overflow:hidden;margin:6px 0 4px}
.mdt .mt-bar i{display:block}
.mdt .mt-probs{display:flex;justify-content:space-between;gap:4px;font-size:12px;margin-bottom:3px}
.mdt .mt-probs b{font-size:15px}
.mdt .mt-stake{background:var(--mdt-alt);display:flex;flex-direction:column;justify-content:center}
.mdt .mt-kpis{display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;border:1px solid var(--mdt-line);border-radius:4px;margin-bottom:8px}
.mdt .mt-kpis>div{padding:6px 8px}
.mdt .mt-kpis>div+div{border-left:1px solid var(--mdt-line)}
.mdt .mt-kpis small{display:block;color:var(--mdt-dim);font-size:11px}
.mdt .mt-kpis b{display:block;font-size:16px;font-weight:800;margin-top:2px}
.mdt .mt-table{border-collapse:collapse;font-size:12px;width:100%;color:inherit}
.mdt .mt-table :is(th,td){position:static;background:transparent;border:0;border-radius:0;text-align:left;padding:4px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;font-size:12px;line-height:1.4}
.mdt .mt-table th{font-weight:500;font-size:11px;color:var(--mdt-dim)}
.mdt .mt-table td{border-top:1px solid var(--mdt-line)}
.mdt .mt-table .mt-num{text-align:right;white-space:nowrap}
.mdt .mt-good{color:var(--mdt-good)}.mdt .mt-bad{color:var(--mdt-bad)}.mdt .mt-dim{color:var(--mdt-dim)}.mdt .mt-hot{color:var(--mdt-acc)}
.mdt .mt-action{background:none;border:0;padding:2px 0;box-shadow:none;color:var(--mdt-acc);font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:normal}
.mdt .mt-action:hover{text-decoration:underline}
.mdt .mt-strip{display:grid;gap:5px;grid-template-columns:repeat(5,minmax(0,1fr));flex:1}
.mdt .mt-fixture{min-width:0;background:var(--mdt-alt);padding:6px;border-radius:3px;font-size:12px;border-bottom:3px solid var(--mdt-dim)}
.mdt .mt-fixture b,.mdt .mt-fixture small{display:block;font-size:11px}
.mdt .mt-fixture small{color:var(--mdt-dim);margin-top:4px}
.mdt .mt-story{display:grid;grid-template-columns:20px minmax(0,1fr);gap:6px;align-items:baseline;border-top:1px solid var(--mdt-line);padding:6px 0;font-size:12px}
.mdt .mt-story>strong{font-weight:800;color:var(--mdt-acc)}
.mdt .mt-story small{display:block;color:var(--mdt-dim);font-size:11px;margin-top:2px}
.mdt .mt-folds{display:flex;gap:6px;flex-wrap:wrap;align-items:flex-start;margin-top:10px}
.mdt .mt-folds>details{max-width:100%;min-width:0;margin:0;border:1px solid var(--mdt-line);border-radius:4px;background:var(--mdt-panel);padding:0}
.mdt .mt-folds>details[open]{flex:1 0 100%}
.mdt .mt-folds>details>summary{padding:7px 10px;font-size:12px;font-weight:600;color:var(--mdt-fg);cursor:pointer;list-style:revert}
.mdt .mt-folds>details>summary::marker{color:var(--mdt-dim)}
.mdt .mt-folds>details[open]>summary{border-bottom:1px solid var(--mdt-line);color:var(--mdt-acc)}
.mdt .mt-body{min-width:0;padding:10px 12px;display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}
.mdt .mt-body>*{min-width:0;max-width:100%}
@container (max-width:1110px){
 .mdt .mt-title{gap:4px 6px}.mdt .mt-title small{font-size:11px}
 .mdt .mt-hero>*{padding:10px}.mdt .mt-team b{font-size:17px}
 .mdt .mt-team img{width:34px;height:34px}.mdt .mt-team{gap:7px}
 .mdt .mt-kpis>div{padding:5px}.mdt .mt-strip{gap:4px}.mdt .mt-fixture{padding:4px}
}
@container (max-width:870px){
 .mdt .mt-hero{grid-template-columns:1fr 1.25fr 1fr}
 .mdt .mt-stake{grid-column:1/-1}
 .mdt .mt-three{grid-template-columns:repeat(2,minmax(0,1fr))}
 .mdt .mt-three>:last-child:nth-child(3){grid-column:1/-1}
}
@container (max-width:640px){
 .mdt .mt-row{grid-template-columns:minmax(0,1fr)}
 .mdt .mt-hero{grid-template-columns:repeat(2,minmax(0,1fr))}
 .mdt .mt-mid{grid-column:1/-1;grid-row:2;border-inline:none;border-top:1px solid var(--mdt-line)}
}

.mdt .mt-top .mt-action{margin-left:auto}
.mdt .mt-folds>details:not([open])>.mt-body{display:none}
.mdt .mt-folds .mt-paper .gxp-meta{display:flex;flex-wrap:wrap;gap:8px 16px}
.mdt .mt-folds .mt-paper .gxp-meta span{white-space:normal;color:var(--mdt-dim)}
.mdt .mt-body .gxp-tbl tr.me td{color:var(--mdt-acc);font-weight:800}
.mdt .mt-body .gxp-tbl tr.gap td{text-align:center}
.mdt .mt-folds .mt-body .cmp{max-width:800px}
.mdt .mt-folds .mt-body .cmp .cl *{white-space:normal}
#view-game:has(.mdt)>.gx-seg [data-gx]{flex-direction:row;justify-content:flex-start}
#view-game:has(.mdt)>.gx-seg [data-gx] small{font-weight:400;color:var(--muted)}
#view-game:has(.mdt)>.gx-seg [data-gx].on small{color:var(--mdt-acc,var(--acc))}
#view-game:has(.mdt)>.gx-seg .gm-auto{white-space:normal}
#view-game .mdt .mt-story{padding:5px 0;align-items:baseline}
#view-game .mdt .mt-story>div:last-child:not(.stx-t){grid-row:1;grid-column:3;justify-self:end;width:auto}
#view-game .mdt .mt-story .stx-pw{width:32px;flex-shrink:0}
#view-game .mdt .mt-story .stx-pwl{display:none}
#view-game .mdt .mt-story .stx-t b{overflow-wrap:anywhere;word-break:keep-all}
#view-game .mdt .mt-story .stx-t small{margin:1px 0 0}
#view-game .mdt .mt-picks button.mt-pick{padding:3px 0}
#view-game .mdt .mt-strip{gap:6px}
#view-game .mdt .mt-hero .mt-team small{font-size:12px}
#view-game .mdt .mt-table .ar{white-space:nowrap}
#view-game .mdt .mt-table .warn small{white-space:normal}
#view-game .mdt .mt-folds>details>summary{line-height:1.35}
@container (max-width:1110px){
 #view-game .mdt .mt-key{font-size:10px}
 #view-game .mdt .mt-title b{font-size:14px}
 #view-game .mdt .mt-hero .mt-team small{font-size:11px}
 #view-game .mdt .mt-panel:not(.mt-hero){padding:8px}
 #view-game .mdt .mt-title{margin-bottom:6px}
 #view-game .mdt .mt-table :is(td,th){padding-block:2px}
 #view-game .mdt .mt-strip{gap:4px}
 #view-game .mdt .mt-folds>details>summary{padding:6px 8px}
}
#view-game:has(.mdt)>.gx-seg{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0;margin:0 auto 8px;max-width:1860px;width:100%}
#view-game:has(.mdt)>.gx-seg [data-gx]{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding:6px 10px;min-height:0;height:auto;min-width:0;max-width:100%;white-space:normal}
#view-game:has(.mdt)>.gx-seg [data-gx] :is(small,b){margin:0;font-size:12px;line-height:1.4;white-space:normal;text-overflow:clip;max-width:none;overflow:visible;overflow-wrap:anywhere}
#view-game:has(.mdt)>.gx-seg [data-gx].on{border-color:var(--acc);box-shadow:inset 0 -2px var(--acc)}
#view-game:has(.mdt)>.gx-seg .gm-auto{margin-left:auto}
#view-game .mdt .mt-table :is(th,td){padding-block:3px;line-height:1.4;overflow:visible;max-width:none}
#view-game .mdt .mt-table :is(th,td):first-child:has(.mt-good,.mt-bad){min-width:56px;white-space:nowrap}
#view-game .mdt .mt-table :is(.mt-good,.mt-bad){display:inline-block;white-space:nowrap;font-size:12px}
#view-game .mdt .mt-table tr:nth-child(even)>td,#view-game .mdt .mt-table th{background:none}
#view-game .mdt .mt-story .stx-t small{white-space:normal;word-break:keep-all;overflow:visible;display:block}
.mdt .mt-stake .hx-stk b{text-transform:uppercase}
.mdt .mt-stake .hx-swing{text-transform:uppercase;order:2}
.mdt .mt-stake .hx-stk{order:1}
.mdt .mt-hero .mt-team small{display:inline-block;margin-right:6px}
.mdt .mt-hero .mt-team .mt-form{display:inline-flex;vertical-align:baseline}
.mdt .mt-hero .mt-team .mt-form i{display:inline-block}
.mdt .mt-panel .mt-table td small{display:inline-block}
.mdt .mt-player .fjp-f{overflow:hidden;display:inline-flex;align-items:center;justify-content:center}
.mdt .mt-player .fjp-f [hidden]{display:none}
.mdt .mt-title small{font-weight:400}
.mdt .mt-top .mt-action{border-bottom:1px solid var(--mdt-line)}
.mdt .mt-body .mt-action{justify-self:start}
@container (min-width:1450px){
 #view-game .mdt .mt-table td{font-size:13px}
 #view-game .mdt .mt-hero .mt-xg{font-size:26px}
 #view-game .mdt .mt-probs{font-size:13px}
 #view-game .mdt .mt-probs b{font-size:18px}
 #view-game .mdt .mt-hero .hx-stk b{font-size:15px}
 #view-game .mdt .mt-hero>*{padding-top:10px;padding-bottom:10px}
}
.mdt .mt-team .mt-form{display:flex;gap:3px;margin-top:6px}
.mdt .mt-away .mt-form{justify-content:flex-end}
.mdt .mt-form i{font:800 10px/16px system-ui;text-align:center;width:17px;color:var(--mdt-dim);background:var(--mdt-alt);border-radius:2px}
.mdt .mt-form .mt-W{background:color-mix(in srgb,var(--mdt-good) 15%,transparent);color:var(--mdt-good)}
.mdt .mt-form .mt-L{background:color-mix(in srgb,var(--mdt-bad) 15%,transparent);color:var(--mdt-bad)}
.mdt .mt-bar i:first-child{background:var(--acc)}.mdt .mt-bar i:nth-child(2){background:var(--faint)}.mdt .mt-bar i:last-child{background:var(--blue,#638ac2)}
.mdt .mt-stake:not(:has(.hx-stk:not([data-hxstake]))){display:none}
.mdt .mt-stake .hx-stk{margin-top:4px;display:block}
.mdt .mt-stake .hx-stk>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 6px;border:0;border-top:1px solid var(--mdt-line);border-radius:0;padding:3px 0;background:none}
.mdt .mt-stake .hx-stk :is(small,b,em){margin:0;color:var(--mdt-fg);font-size:12px;white-space:normal}
.mdt .mt-stake .hx-stk b{margin-left:auto;font-size:13px}
.mdt .mt-stake .hx-stk .w b{color:var(--mdt-good)}.mdt .mt-stake .hx-stk .l b{color:var(--mdt-bad)}
.mdt .mt-stake .hx-stk em{min-width:48px;text-align:right;color:var(--mdt-dim)}
.mdt .mt-stake .hx-swing{font-size:11px;line-height:1.4;color:var(--mdt-dim);margin:2px 0 0}
.mdt .mt-row>:only-child{grid-column:1/-1;width:100%;max-width:1080px}
.mdt .mt-map .vz-om{max-width:900px;width:100%}
.mdt .mt-map :is(.vz-om,.vz-omb){white-space:normal}
.mdt .mt-body .mt-dim{color:var(--mdt-dim)}
.mdt .mt-body .mt-action+small{display:block}
.mdt .mt-three:has(>:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
.mdt .mt-kpis>div{min-width:0}
.mdt .mt-table td:has(.mt-dim),.mdt .mt-table:has(.mt-dim) th:last-child{text-align:right}
.mdt .mt-table small,.mdt .mt-table .warn{color:var(--mdt-acc)}
.mdt .mt-table .ar{color:var(--mdt-dim)}
.mdt .mt-table .oc-rt{font-weight:800;font-size:13px;font-style:normal;background:none;color:inherit;padding:0}
.mdt .mt-table td:first-child:has(.mt-good,.mt-bad){width:48px}
.mdt .mt-table :is(.mt-good,.mt-bad){background:color-mix(in srgb,currentColor 12%,transparent);padding:2px 4px;border-radius:2px;font-weight:600}
.mdt .mt-table+.mt-table{margin-top:6px}
.mdt .mt-panel .pc-out{display:flex;flex-wrap:wrap;margin:2px 0 6px;gap:4px 8px;font-size:12px}
.mdt .mt-panel .pc-out>b{white-space:normal;max-width:100%;overflow:visible;font-size:12px}
.mdt .mt-panel .pc-out i{margin-left:4px;color:var(--mdt-dim)}
.mdt .mt-panel .fjp{margin:0;padding:0;border:0;background:none}
.mdt .mt-picks .mt-pick{display:grid;grid-template-columns:minmax(0,1fr) 28px 34px 42px 38px;align-items:center;gap:4px;padding:4px 2px;border:none;background:none;border-radius:0;box-shadow:none;width:100%;font:inherit;font-size:12px;color:inherit;text-align:right;white-space:normal}
.mdt .mt-picks div.mt-pick{font-size:11px;color:var(--mdt-dim)}
.mdt .mt-picks .mt-pick>:first-child{text-align:left}
.mdt .mt-picks button.mt-pick{border-top:1px solid var(--mdt-line);cursor:pointer}
.mdt .mt-picks button.mt-pick:is(.on,:hover){background:var(--mdt-alt)}
.mdt .mt-picks button.mt-pick em{position:static;font:inherit;font-size:11px;color:var(--mdt-dim);text-align:center;border:1px solid var(--mdt-line);border-radius:3px;padding:2px}
.mdt .mt-picks button.on em{background:var(--acc);color:var(--acc-ink,#161616)}
.mdt .mt-player{min-width:0;display:flex;align-items:center;gap:5px}
.mdt .mt-player .fjp-f,.mdt .mt-player .fjp-img{flex:none;width:22px;height:22px}
.mdt .mt-story .stx-t{min-width:0}
.mdt .mt-story .stx-t b{white-space:normal;overflow:visible;display:block;font-size:13px;color:inherit;line-height:1.4}
.mdt .mt-story .stx-tag{font-size:10px;color:var(--mdt-dim);border:1px solid var(--mdt-line);border-radius:2px;padding:1px 4px;background:none;margin-right:5px;white-space:nowrap}
.mdt .mt-story>div:last-child:not(.stx-t){grid-column:2;width:100%;display:flex;gap:8px;align-items:center}
.mdt .mt-story .stx-pw{width:54px;height:2px;border-radius:0}
.mdt .mt-story .stx-pw i{background:var(--acc)}
.mdt .mt-story .stx-pwl{font-size:10px;color:var(--mdt-dim);margin:0}
.mdt .mt-fixture{border-color:var(--c,var(--mdt-dim));border-color:color-mix(in srgb,var(--c,var(--mdt-dim)) 76%,var(--mdt-dim));line-height:1.55}
.mdt .mt-fixture b{margin-bottom:3px}
.mdt .mt-strip{flex:0 0 auto}
.mdt .mt-folds summary::after{content:none}
.mdt .mt-folds details[open]>.mt-body{color:var(--mdt-fg);font-size:13px;line-height:1.55}
.mdt .mt-body :is(h2,h4,h5,p,dl){margin:0}
.mdt .mt-body :is(.pc-note,.pc-same,.pc-k,.pc-k em,.pc-k span){white-space:normal;color:inherit;font-size:13px;overflow:visible}
.mdt .mt-body .pc-k{display:flex;flex-wrap:wrap;gap:6px}
.mdt .mt-body .pc-same b{white-space:normal}
.mdt .mt-body .gxp-duel{display:grid;grid-template-columns:1fr 2fr 2fr;max-width:780px}
.mdt .mt-body :is(dd,dt){margin:0;padding:4px;border-bottom:1px solid var(--mdt-line)}
.mdt .mt-body h2{font-size:18px}
.mdt .mt-body [data-np1-article]>div{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px}
.mdt .mt-body .gxp-sub{grid-column:1/-1;font-weight:600;color:var(--mdt-acc)}
.mdt .mt-body .gxp-tbl h5{font-size:13px}.mdt .mt-body .gxp-tbl small{margin-left:10px;color:var(--mdt-dim)}
.mdt .mt-body .gxp-tbl table{width:100%;border-collapse:collapse}
.mdt .mt-body .gxp-tbl :is(th,td){position:static;font-size:12px;text-align:right;white-space:normal;padding:4px;color:inherit;background:transparent;border-bottom:1px solid var(--mdt-line)}
.mdt .mt-body .gxp-tbl :is(th,td):nth-child(2){text-align:left}
.mdt .mt-body .gxp-tbl tr[class]{background:var(--mdt-alt)}
.mdt .mt-body .gxp-tbl tr.op td{font-weight:600}
.mdt .mt-body .gxp-lede p{margin-bottom:8px}
.mdt .mt-paper{display:flex;flex-wrap:wrap}.mdt .mt-paper>:not(button){flex:1 0 100%}
.mdt .mt-body :is(.omks,.opow,.oscs){max-width:840px}
.mdt .mt-body .oscs{display:flex;flex-wrap:wrap}
.mdt .mt-body .osc{display:inline-flex;gap:6px;padding:4px 8px;background:var(--mdt-alt);margin:2px}
.mdt .mt-body .omk{display:grid;grid-template-columns:160px 1fr 48px;align-items:center;gap:8px}
.mdt .mt-body .omk i{display:block;background:var(--mdt-alt);height:5px}
.mdt .mt-body .omk i i{background:var(--acc)}
.mdt .mt-body .opow>div{display:flex;gap:12px;flex-wrap:wrap}
.mdt .mt-body .h2h{display:flex;gap:8px;flex-wrap:wrap}
.mdt[data-look=paper]{--mdt-fg:#30271d;--mdt-dim:#655741;--mdt-panel:#f8f1df;--mdt-alt:#ede3ce;--mdt-line:#cbbfa8;--mdt-acc:#935318;--mdt-good:#246338;--mdt-bad:#98372b}
.mdt[data-look=paper] .mt-top{background:var(--mdt-panel);padding:6px 10px}
.mdt[data-look=paper] .mt-team b,.mdt[data-look=paper] h2{font-family:Georgia,"Batang",serif}
.mdt[data-look=opta]{--mdt-panel:#131e30;--mdt-fg:#f5f7fc;--mdt-dim:#bac9df;--mdt-alt:#1c2b40;--mdt-line:#34465a;--mdt-acc:#66dbdc;--mdt-good:#7ccc9b;--mdt-bad:#f49684}
.mdt[data-look=opta] .mt-top{background:var(--mdt-panel);padding:6px 10px}
@container (min-width:871px){
 .mdt .mt-hero:not(:has(.hx-stk:not([data-hxstake]))){grid-template-columns:1fr 1.1fr 1fr}
}
@container (max-width:1110px){
 .mdt .mt-picks .mt-pick{grid-template-columns:minmax(0,1fr) 20px 26px 36px 30px;gap:2px}
 .mdt .mt-story>div:last-child:not(.stx-t){display:none}
 .mdt .mt-team img{width:30px;height:30px}
 .mdt .mt-hero>*{padding:8px}
 .mdt .mt-stake .hx-stk em{min-width:40px}
}
@container (min-width:1450px){
 .mdt .mt-row{gap:14px;margin-top:14px}
 .mdt .mt-panel:not(.mt-hero){padding:13px 16px}
 .mdt .mt-hero>*{padding:16px 18px}
 .mdt .mt-team b{font-size:24px}
 .mdt .mt-title b{font-size:16px}
 .mdt .mt-title small,.mdt .mt-kpis small,.mdt .mt-fixture small,.mdt .mt-key,.mdt .mt-team small{font-size:12px}
 .mdt .mt-table td,.mdt .mt-picks button.mt-pick,.mdt .mt-fixture b,.mdt .mt-fixture,.mdt .mt-story .stx-t b{font-size:14px}
 .mdt .mt-table td{padding-block:5px}
 .mdt .mt-kpis>div{padding:8px 10px}
 .mdt .mt-kpis b{font-size:18px}
 .mdt .mt-fixture{padding:8px}
}
@container (max-width:640px){
 .mdt .mt-three:has(>:nth-child(2):last-child),.mdt .mt-body [data-np1-article]>div{grid-template-columns:minmax(0,1fr)}
}
/* R2. The compact next-match view remains inside its own lazy module. */
#view-game .mdt.mt2 {
  --mt-body:15px;--mt-note:13px;--mt-title:18px;--mt-big:24px;--mt-space:16px;
  max-width:1580px;font-size:var(--mt-body);line-height:1.5;
}
#view-game:has(.mdt.mt2)>.gx-seg{max-width:1580px}
#view-game:has(.mdt.mt2)>.gx-seg [data-gx=next].on b{display:none}
#view-game:has(.mdt.mt2)>.gx-seg [data-gx] :is(small,b){font-size:13px}
#view-game .mt2 .mt-top{gap:8px 12px;margin:12px 0 10px;font-size:var(--mt-note)}
#view-game .mt2 .mt-top .mt-day{background:var(--acc);color:var(--acc-ink,#171717);font-weight:900;padding:3px 10px;border-radius:4px}
#view-game .mt2 .mt-top .mt-meta{font-weight:650;color:var(--mdt-fg)}
#view-game .mt2 .mt-hero{border-radius:9px;overflow:visible;border-top:3px solid var(--mdt-acc)}
#view-game .mt2 .mt-hero>*{padding:var(--mt-space)}
#view-game .mt2 .mt-hero .mt-team{gap:12px;justify-content:center}
#view-game .mt2 .mt-hero .mt-team img{width:48px;height:48px;max-width:48px}
#view-game .mt2 .mt-team b{font-size:var(--mt-big);line-height:1.3;text-wrap:balance}
#view-game .mdt.mt2 .mt-hero .mt-team small{display:block;font-size:var(--mt-note);margin:4px 0}
#view-game .mt2 .mt-form i{width:22px;line-height:22px;font-weight:700;font-family:inherit;font-size:var(--mt-note);font-style:normal}
#view-game .mt2 .mt-hero .mt-xg{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:calc(var(--mt-big) + 5px);line-height:1.25}
#view-game .mt2 .mt-xg span{font-size:var(--mt-note);letter-spacing:0}
#view-game .mt2 .mt-mid .mt-probs{margin:12px 0 0;font-size:var(--mt-note)}
#view-game .mt2 .mt-mid .mt-probs>span{white-space:normal}
#view-game .mt2 .mt-probs b{font-size:var(--mt-title)}
#view-game .mt2 .mt-probs>span:first-child b{color:var(--mdt-acc)}
#view-game .mt2 .mt-mid .mt-bar{height:9px;gap:2px;margin:5px 0 8px}
#view-game .mt2 .mt-mid>small{font-size:var(--mt-note);line-height:1.5}
#view-game .mt2 .mt-hero .mt-stake{display:flex;border-inline-start:1px solid var(--mdt-line);border-radius:0 7px 7px 0}
#view-game .mt2 .mt-stake .mt-key{font-size:var(--mt-body);letter-spacing:0}
#view-game .mt2 .mt-stake .hx-stk[data-hxstake],
#view-game .mt2 .mt-stake:has(.hx-stk:not([data-hxstake])) .mt-impact{display:none}
#view-game .mt2 .mt-stake .hx-stk>div{align-items:baseline;padding-block:4px;gap:3px 6px}
#view-game .mt2 .mt-stake .hx-stk :is(small,em),#view-game .mt2 .mt-stake .hx-swing{font-size:var(--mt-note)}
#view-game .mt2 .mt-stake .hx-stk b{font-size:var(--mt-body)}
#view-game .mt2 .mt-stake .hx-stk.one em{flex-basis:100%;text-align:left}
#view-game .mt2 .mt-impact b{font-size:var(--mt-title);display:block;margin:8px 0 2px}
#view-game .mt2 .mt-impact small{color:var(--mdt-dim);font-size:var(--mt-note)}
@container (min-width:930px){
 #view-game .mt2 .mt-hero{grid-template-columns:minmax(0,.91fr) minmax(260px,1.16fr) minmax(0,.91fr) minmax(214px,1.02fr)}
}
@container (max-width:1200px){
 #view-game .mdt.mt2 .mt-hero{--mt-big:19px;--mt-title:16px;--mt-body:14px;--mt-note:12px;--mt-space:11px}
 #view-game .mt2 .mt-hero .mt-team img{width:34px;height:34px;max-width:34px}
 #view-game .mt2 .mt-hero .mt-team{gap:7px}
 #view-game .mt2 .mt-mid .mt-probs{margin-top:8px}
}
@container (min-width:641px) and (max-width:929px){
 #view-game .mt2 .mt-hero{grid-template-columns:minmax(0,1fr) minmax(244px,1.25fr) minmax(0,1fr)}
 #view-game .mt2 .mt-hero .mt-stake{grid-column:1/-1;display:grid;grid-template-columns:1fr 2.6fr;gap:6px 12px;align-items:center}
 #view-game .mt2 .mt-stake .hx-stk:not([data-hxstake],.one){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0}
 #view-game .mt2 .mt-stake .hx-stk>div{padding:0;border-top:none}
 #view-game .mt2 .mt-stake .hx-stk em{min-width:0}
 #view-game .mt2 .mt-stake .hx-swing{grid-column:1/-1}
}
@container (max-width:640px){
 #view-game .mt2 .mt-hero .mt-team{flex-direction:column;text-align:center}
 #view-game .mt2 .mt-hero .mt-away img{order:-1}
 #view-game .mt2 .mt-hero .mt-stake{grid-column:1/-1}
}
@media (min-width:2200px){
 #view-game .mdt.mt2,#view-game:has(.mdt.mt2)>.gx-seg{max-width:1824px}
 #view-game .mdt.mt2{--mt-body:17px;--mt-note:15px;--mt-title:21px;--mt-big:28px;--mt-space:21px}
 #view-game .mt2 .mt-hero .mt-team img{width:56px;height:56px;max-width:56px}
 #view-game .mt2 .mt-form i{width:25px;line-height:25px}
 /* Keep page-specific sizes when the shared XL sheet finishes loading. */
 body.v6 #main > #view-game .mdt.mt2 .mt-title b{font-size:var(--mt-title)}
 body.v6 #main > #view-game .mdt.mt2 :is(.mt-stake .mt-key,.mt-stake .hx-stk b,.mt-pair .mt-table td,.mt-flags td b,.mt-folds>details>summary){font-size:var(--mt-body)}
 body.v6 #main > #view-game .mdt.mt2 :is(.mt-top,.mt-action,.mt-hero small,.mt-stake .hx-swing,.mt-title small,.mt-table th,.mt-foot){font-size:var(--mt-note)}
 #view-game:has(.mdt.mt2)>.gx-seg [data-gx] :is(small,b){font-size:15px}
}
/* Native disclosures. Their source controls, paper slot and six keys stay intact. */
#view-game .mt2 .mt-folds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:var(--mt-space);align-items:start}
#view-game .mt2 .mt-folds>details{border-radius:6px;overflow:visible}
#view-game .mt2 .mt-folds>details[open]{grid-column:1/-1}
#view-game .mt2 .mt-folds>details>summary{display:flex;align-items:center;justify-content:space-between;gap:10px;list-style:none;min-height:44px;padding:10px var(--mt-space);font-size:var(--mt-body);font-weight:700;cursor:pointer}
#view-game .mt2 .mt-folds>details>summary::before{content:none!important}
#view-game .mt2 .mt-folds>details>summary::-webkit-details-marker{display:none}
#view-game .mt2 .mt-folds>details>summary::after{content:"";flex:none;display:inline-block;position:static;transform:rotate(45deg);width:7px;height:7px;border:solid var(--mdt-acc);border-width:0 2px 2px 0;margin:-4px 3px 0 0}
#view-game .mt2 .mt-folds>details[open]>summary::after{transform:rotate(225deg);margin-top:4px}
#view-game .mt2 .mt-folds>details>summary:hover{background:var(--mdt-alt)}
#view-game .mt2 .mt-folds details[open]>.mt-body{font-size:var(--mt-body);line-height:1.6;padding:var(--mt-space);gap:12px}
#view-game .mt2 .mt-body :is(.mt-dim,.mt-foot,.mt-action,.pc-note,.pc-same,.pc-k,.pc-k em,.pc-k span,.mt-story .stx-t small,.gxp-tbl table th,.mt-pick em){font-size:var(--mt-note)}
#view-game .mt2 .mt-body :is(.mt-story .stx-t b,.mt-pick,.mt-table td,.gxp-tbl table td){font-size:var(--mt-body)}
#view-game .mt2 .mt-body .mt-story>div:last-child:not(.stx-t){display:flex;gap:6px;flex-wrap:wrap}
#view-game .mt2 .mt-story .stx-pwl{display:inline;font-size:var(--mt-note)}
#view-game .mt2 .mt-body :is(p,li,.mt-story .stx-t,.mt-dim,.pc-k,.pc-same,.pc-note){max-width:56em;overflow-wrap:anywhere}
#view-game .mt2 .mt-body :is(.mt-story,.mt-picks,.mt-table,.mt-fixture,.gxp-duel){max-width:68em}
/* Keep the original paper table readable on a skin panel. Reserve numeric
   columns before wrapping a long team name. */
#view-game .mt2 .mt-paper .gxp-tbl{max-width:none;min-width:0}
#view-game .mt2 .mt-paper .gxp-tbl :is(h5,table){color:var(--mdt-fg);border-color:var(--mdt-line);font-size:var(--mt-body)}
#view-game .mt2 .mt-paper .gxp-tbl :is(th,small){color:var(--mdt-dim)!important;font-size:var(--mt-note)}
#view-game .mt2 .mt-paper .gxp-tbl :is(th,td){white-space:nowrap;padding:.3em .45em!important;width:auto;max-width:none}
#view-game .mt2 .mt-paper .gxp-tbl :is(th,td):nth-child(2){white-space:normal;width:100%;overflow:visible;overflow-wrap:anywhere}
#view-game .mt2 .mt-body .mt-strip{gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr))!important}
#view-game .mt2 .mt-body .mt-fixture{padding:12px}
#view-game .mt2 .mt-stake :is(.hx-swing,.hx-stk b){text-transform:none}
#view-game .mt2 .mt-body .gr-row .gr-name,#view-game .mt2 .mt-body .gr-why{white-space:normal;overflow:visible;overflow-wrap:anywhere}
#view-game .mt2 .mt-body .gr-wrap{gap:var(--mt-space)}
#view-game .mt2 .mt-body .gr-meta{font-size:var(--mt-note)}
#view-game .mt2 .mt-body .gx7-ready .gr-row:not(.gr-head){font-size:var(--mt-body)}
#view-game .mt2 .mt-body .gx7-ready .gx7-kpis small{font-size:var(--mt-note)}
@container (max-width:1100px){
 #view-game .mt2 .mt-folds{--mt-body:14px;--mt-note:12px;--mt-space:12px;gap:7px}
 #view-game .mt2 .mt-folds>details>summary{min-height:38px;padding-block:7px}
}
@container (max-width:790px){
 #view-game .mt2 .mt-paper [data-np1-article]>div{grid-template-columns:minmax(0,1fr)}
 #view-game .mt2 .mt-folds{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container (max-width:490px){
 #view-game .mt2 .mt-folds{grid-template-columns:minmax(0,1fr)}
 #view-game .mt2 .mt-body .omk{grid-template-columns:minmax(0,1fr) minmax(30px,1fr) 48px}
 #view-game .mt2 .mt-body .mt-story>div:last-child:not(.stx-t){grid-column:2;grid-row:2;justify-self:start}
}
/* pm-a-v1. Broadcast preview sheet: hero, stake strip, two rows of three, one tab bar. */
#view-game .mdt.mta{--mta-us:var(--acc,#efb13f);--mta-op:color-mix(in srgb,var(--blue,#638ac2) 45%,var(--mdt-fg));--mta-club:var(--club-acc,var(--acc,#efb13f))}
#view-game .mdt.mta .mt-hero{grid-template-columns:minmax(0,1fr) minmax(280px,.72fr) minmax(0,1fr);overflow:hidden;
  background:linear-gradient(100deg,color-mix(in srgb,var(--mta-club) 36%,transparent),transparent 38%,transparent 62%,color-mix(in srgb,var(--mta-op) 30%,transparent)),var(--mdt-panel)}
#view-game .mdt.mta .mt-hero .mt-team{justify-content:flex-start;gap:18px;padding-inline:calc(var(--mt-space) + 10px)}
#view-game .mdt.mta .mt-hero .mt-away{justify-content:flex-end}
#view-game .mdt.mta .mt-hero .mt-team img{width:84px;height:84px;max-width:84px;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}
#view-game .mdt.mta .mt-hero .mt-team b{font-size:calc(var(--mt-big) + 8px);font-weight:900;line-height:1.15}
#view-game .mdt.mta .mt-hero .mt-team small{font-weight:650;color:var(--mdt-fg)}
#view-game .mdt.mta .mt-mid{background:color-mix(in srgb,var(--mdt-panel) 78%,transparent);gap:6px;align-items:center}
#view-game .mdt.mta .mt-mid>.mt-key{letter-spacing:.08em}
#view-game .mdt.mta .mt-hero .mt-xg{width:100%;gap:12px;font-size:calc(var(--mt-big) + 16px);font-weight:900;line-height:1}
#view-game .mdt.mta .mt-xg>b:first-child{color:var(--mta-us)}#view-game .mdt.mta .mt-xg>b:last-child{color:var(--mta-op)}
#view-game .mdt.mta .mta-bal{flex:1;display:flex;gap:2px;height:10px;border-radius:5px;overflow:hidden;background:var(--mta-op)}
#view-game .mdt.mta .mta-bal i{display:block;background:var(--mta-us);box-shadow:0 0 10px color-mix(in srgb,var(--mta-us) 60%,transparent)}
#view-game .mdt.mta .mta-bal i+i{flex:1;background:var(--mta-op);box-shadow:none}
#view-game .mdt.mta .mta-score{display:flex;align-items:baseline;gap:10px;justify-content:center}
#view-game .mdt.mta .mta-score b{font-size:var(--mt-title);font-weight:900}
#view-game .mdt.mta .mta-stake{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:6px 20px;margin-top:10px;padding:10px 18px;border-radius:8px;border-inline-start:1px solid var(--mdt-line)}
#view-game .mdt.mta .mta-stake:has(.hx-swing){grid-template-columns:auto minmax(0,3fr) minmax(0,1.25fr)}
#view-game .mdt.mta .mta-stake .mt-key{font-size:var(--mt-note);white-space:nowrap}
#view-game .mdt.mta .mta-stake .hx-stk:not([data-hxstake],.one){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:0}
#view-game .mdt.mta .mta-stake .hx-stk>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;border:0;border-inline-start:1px solid var(--mdt-line);padding:2px 18px;background:none}
#view-game .mdt.mta .mta-stake .hx-stk small{font-size:var(--mt-body);font-weight:800}
#view-game .mdt.mta .mta-stake .hx-stk .w small{color:var(--mdt-good)}#view-game .mdt.mta .mta-stake .hx-stk .l small{color:var(--mdt-bad)}
#view-game .mdt.mta .mta-stake .hx-stk b{margin:0;font-size:var(--mt-title);font-weight:900;color:var(--mdt-fg)}
#view-game .mdt.mta .mta-stake .hx-stk em{margin-left:auto;min-width:0;font-weight:800;font-style:normal;font-size:var(--mt-note)}
#view-game .mdt.mta .mta-stake .hx-stk .w em{color:var(--mdt-good)}#view-game .mdt.mta .mta-stake .hx-stk .l em{color:var(--mdt-bad)}
#view-game .mdt.mta .mta-stake .hx-swing{margin:0;padding-inline-start:18px;border-inline-start:1px solid var(--mdt-line);line-height:1.45;color:var(--mdt-fg)}
#view-game .mdt.mta .mta-stake .mt-impact{display:flex;align-items:baseline;gap:12px}
#view-game .mdt.mta .mta-stake .mt-impact b{margin:0}
#view-game .mdt.mta .mta-row{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr);gap:10px;margin-top:10px;align-items:stretch}
#view-game .mdt.mta .mta-row:has(>:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
#view-game .mdt.mta .mta-row>.mt-panel{border-radius:8px;padding:0 14px 12px;overflow:hidden}
#view-game .mdt.mta .mta-row>.mt-panel>.mt-title{margin:0 -14px 12px;padding:9px 14px;border:0;border-left:4px solid var(--mta-us);border-bottom:1px solid var(--mdt-line);
  background:linear-gradient(90deg,color-mix(in srgb,var(--mta-us) 20%,transparent),transparent 64%)}
#view-game .mdt.mta .mta-row .mt-title b{font-size:var(--mt-title);font-weight:900}
#view-game .mdt.mta .mta-row .mt-title small{font-size:var(--mt-note)}
#view-game .mdt.mta .mta-tag{font-size:12px;font-weight:800;line-height:1;font-style:normal;color:var(--mdt-good);border:1px solid currentColor;border-radius:4px;padding:3px 7px}
#view-game .mdt.mta .mta-row .mt-kpis{border:0;gap:8px;margin:10px 0 0}
#view-game .mdt.mta .mta-row .mt-kpis>div{background:var(--mdt-alt);border:0;border-radius:6px;padding:8px 10px}
#view-game .mdt.mta .mta-row .mt-kpis small{font-size:var(--mt-note)}#view-game .mdt.mta .mta-row .mt-kpis b{font-size:var(--mt-title);font-weight:900}
#view-game .mdt.mta .mta-row .mt-opp .mt-kpis{margin:0 0 8px}
#view-game .mdt.mta .mta-row .mt-table :is(th,td){font-size:var(--mt-body);padding:6px 5px}
#view-game .mdt.mta .mta-row .mt-table th,#view-game .mdt.mta .mta-row .mt-table :is(.mt-good,.mt-bad,.mt-dim,.mt-hot){font-size:var(--mt-note)}
#view-game .mdt.mta .mta-row .mt-table :is(.mt-good,.mt-bad){padding:3px 7px;border-radius:4px;font-weight:800}
#view-game .mdt.mta .mta-row .mt-foot{font-size:var(--mt-note);margin-top:auto;padding-top:8px}
#view-game .mdt.mta .mta-row .mt-empty{color:var(--mdt-dim);font-size:var(--mt-body)}
#view-game .mdt.mta .mta-cmp-h{display:flex;justify-content:space-between;font-size:var(--mt-body);margin-bottom:4px}
#view-game .mdt.mta .mta-cmp-h b:first-child{color:var(--mta-us)}#view-game .mdt.mta .mta-cmp-h b:last-child{color:var(--mta-op)}
#view-game .mdt.mta .mta-dual{display:grid;grid-template-columns:52px minmax(0,1fr) 52px minmax(0,1fr) 52px;align-items:center;gap:8px;padding:5px 0}
#view-game .mdt.mta .mta-dual>span{text-align:center;font-size:var(--mt-note);font-weight:700;color:var(--mdt-dim)}
#view-game .mdt.mta .mta-fig b{display:block;font-size:var(--mt-title);font-weight:900;line-height:1.1}
#view-game .mdt.mta .mta-fig small{display:block;font-size:11px;font-weight:700;color:var(--mdt-dim)}
#view-game .mdt.mta .mta-fig.us b{color:var(--mta-us)}#view-game .mdt.mta .mta-fig.op{text-align:right}#view-game .mdt.mta .mta-fig.op b{color:var(--mta-op)}
#view-game .mdt.mta .mta-rail{display:flex;height:9px;border-radius:5px;background:var(--mdt-alt);overflow:hidden}
#view-game .mdt.mta .mta-rail.us{justify-content:flex-end}
#view-game .mdt.mta .mta-rail i{display:block;border-radius:5px;background:var(--mta-op)}
#view-game .mdt.mta .mta-rail.us i{background:var(--mta-us);box-shadow:0 0 9px color-mix(in srgb,var(--mta-us) 55%,transparent)}
#view-game .mdt.mta .mta-pitch{position:relative;flex:1 1 auto;min-height:290px;border-radius:8px;border:2px solid rgba(255,255,255,.42);overflow:hidden;
  background:linear-gradient(90deg,transparent calc(50% - 1px),rgba(255,255,255,.4) calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px)),repeating-linear-gradient(90deg,#1d5b45 0 10%,#1a5340 10% 20%)}
#view-game .mdt.mta .mta-pitch::before,#view-game .mdt.mta .mta-pitch::after{content:"";position:absolute;top:22%;bottom:22%;width:11%;border:2px solid rgba(255,255,255,.4)}
#view-game .mdt.mta .mta-pitch::before{left:-2px}#view-game .mdt.mta .mta-pitch::after{right:-2px}
#view-game .mdt.mta .mta-man{position:absolute;transform:translate(-50%,-50%);text-align:center;z-index:1;display:grid;justify-items:center;gap:2px}
#view-game .mdt.mta .mta-man i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font-size:10px;font-weight:900;line-height:1;letter-spacing:-.02em;font-style:normal;color:#17130a;background:var(--mta-us);border:2px solid #fff}
#view-game .mdt.mta .mta-man i.absent{color:#fff;background:#972d32;font-size:11px}
#view-game .mdt.mta .mta-man span{font-size:12px;font-weight:800;color:#fff;background:rgba(0,0,0,.62);padding:1px 6px;border-radius:3px;white-space:nowrap;max-width:88px;overflow:hidden;text-overflow:ellipsis}
#view-game .mdt.mta .mta-out{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-top:10px;font-size:var(--mt-note)}
#view-game .mdt.mta .mta-out b{background:color-mix(in srgb,currentColor 14%,transparent);padding:2px 8px;border-radius:4px}
#view-game .mdt.mta .mta-tally{display:flex;align-items:center;gap:6px;margin-bottom:6px}
#view-game .mdt.mta .mta-tally>div{background:var(--mdt-alt);border-radius:6px;padding:4px 14px;text-align:center}
#view-game .mdt.mta .mta-tally b{display:block;font-size:var(--mt-big);font-weight:900;line-height:1.1}
#view-game .mdt.mta .mta-tally small{font-size:11px;color:var(--mdt-dim);font-weight:700}
#view-game .mdt.mta .mta-tally span{margin-left:8px;font-weight:700;font-size:var(--mt-note)}
#view-game .mdt.mta .mta-meet{display:grid;grid-template-columns:auto 26px minmax(0,1fr) auto 62px;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--mdt-line);font-size:var(--mt-body)}
#view-game .mdt.mta .mta-meet time{color:var(--mdt-dim);font-size:var(--mt-note)}
#view-game .mdt.mta .mta-meet :is(img,.mta-nologo){width:26px;height:26px;object-fit:contain}
#view-game .mdt.mta .mta-meet .mta-nologo{border-radius:50%;background:var(--mdt-alt)}
#view-game .mdt.mta .mta-meet em{font-style:normal;font-weight:800;font-size:var(--mt-note);padding:2px 9px;border-radius:4px;background:color-mix(in srgb,currentColor 14%,transparent)}
#view-game .mdt.mta .mta-meet b{text-align:right;font-size:var(--mt-title);font-weight:900}
#view-game .mdt.mta .mta-row .mt-story{font-size:var(--mt-body);padding:8px 0}
#view-game .mdt.mta .mta-row .mt-story:first-of-type{border-top:0;padding-top:0}
#view-game .mdt.mta .mta-row .mt-story .stx-t b{font-size:var(--mt-body)}
#view-game .mdt.mta .mta-row .mt-story small{font-size:var(--mt-note)}
#view-game .mdt.mta .mta-sub{margin:12px 0 6px;font-size:var(--mt-note);font-weight:800;color:var(--mdt-acc)}
#view-game .mdt.mta .mta-row .mt-strip{flex:0 0 auto;gap:6px}
#view-game .mdt.mta .mta-row .mt-fixture{border-radius:6px;padding:8px;font-size:var(--mt-note)}
#view-game .mdt.mta .mta-row .mt-fixture :is(b,small){font-size:var(--mt-note)}
#view-game .mdt.mta .mt-folds{display:block;margin-top:10px;background:var(--mdt-panel);border:1px solid var(--mdt-line);border-radius:8px}
#view-game .mdt.mta .mta-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 10px}
#view-game .mdt.mta .mta-tabs span{font-size:var(--mt-note);font-weight:800;color:var(--mdt-dim);margin-inline:4px 6px}
#view-game .mdt.mta .mta-tabs button{min-height:36px;padding:6px 16px;border:0;border-radius:6px;background:var(--mdt-alt);color:var(--mdt-fg);font:inherit;font-size:var(--mt-note);font-weight:800;cursor:pointer;box-shadow:none}
#view-game .mdt.mta .mta-tabs button:hover{background:color-mix(in srgb,var(--mta-us) 22%,var(--mdt-alt))}
#view-game .mdt.mta .mta-tabs button.on{background:var(--mta-us);color:var(--acc-ink,#17130a)}
#view-game .mdt.mta .mt-folds>details{border:0;border-radius:0;background:none}
#view-game .mdt.mta .mt-folds>details:not([open]),#view-game .mdt.mta .mt-folds>details>summary{display:none}
#view-game .mdt.mta .mt-folds>details[open]{border-top:1px solid var(--mdt-line)}
@container (max-width:1200px){
 #view-game .mdt.mta .mt-hero .mt-team img{width:54px;height:54px;max-width:54px}
 #view-game .mdt.mta .mt-hero .mt-team{gap:10px;padding-inline:var(--mt-space)}
 #view-game .mdt.mta .mt-hero .mt-team b{font-size:calc(var(--mt-big) + 3px)}
 #view-game .mdt.mta .mt-hero{grid-template-columns:minmax(0,1fr) minmax(220px,.8fr) minmax(0,1fr)}
 #view-game .mdt.mta .mta-row{grid-template-columns:repeat(2,minmax(0,1fr))}
 #view-game .mdt.mta .mta-row>:last-child:nth-child(3){grid-column:1/-1}
 #view-game .mdt.mta .mta-stake,#view-game .mdt.mta .mta-stake:has(.hx-swing){grid-template-columns:minmax(0,1fr)}
 #view-game .mdt.mta .mta-stake .hx-swing{border:0;padding:0}
 #view-game .mdt.mta .mta-stake .hx-stk>div{padding:2px 10px}
}
@container (max-width:760px){
 #view-game .mdt.mta .mta-row{grid-template-columns:minmax(0,1fr)}
 #view-game .mdt.mta .mt-hero{grid-template-columns:repeat(2,minmax(0,1fr))}
 #view-game .mdt.mta .mt-hero .mt-team{flex-direction:column;text-align:center}
 #view-game .mdt.mta .mt-hero .mt-away img{order:-1}
 #view-game .mdt.mta .mta-stake .hx-stk:not([data-hxstake],.one){grid-template-columns:minmax(0,1fr)}
}
`;
  const one = (root, sel) => root && root.querySelector(sel);
  const many = (root, sel) => root ? Array.from(root.querySelectorAll(sel)) : [];
  const text = el => el ? el.textContent.trim() : '';
  const label = el => text(el).replace(/^[^\p{L}\p{N}]+/u, '');
  function node(tag, cls, ...children) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.append(...children.filter(x => x != null && x !== false));
    return el;
  }
  const div = (cls, ...children) => node('div', cls, ...children);
  const key = title => node('span', 'mt-key', title);
  function card(heading, title, note, ...children) {
    const content = children.filter(Boolean);
    if (!content.length) return null;
    return node('section', 'mt-panel', div('mt-title', heading && key(heading),
      node('b', '', title), note && node('small', '', note)), ...content);
  }
  function foot(...children) {
    return children.some(Boolean) ? div('mt-foot', ...children) : null;
  }
  function metrics(pairs) {
    const cols = pairs.filter(p => p[1] != null && p[1] !== '');
    return cols.length ? div('mt-kpis', ...cols.map(([name, value, cls]) =>
      div('', node('small', '', name), node('b', cls, value)))) : null;
  }
  function table(headers, rows, numeric) {
    if (!rows.length) return null;
    const row = (arr, tag) => node('tr', '', ...arr.map((val, i) =>
      node(tag, numeric.includes(i) ? 'mt-num' : '', val)));
    return node('table', 'mt-table', node('thead', '', row(headers, 'th')),
      node('tbody', '', ...rows.map(r => row(r, 'td'))));
  }
  function action(el) {
    if (!el) return null;
    el.textContent = label(el);
    el.className = 'mt-action';
    return el;
  }
  function form(row, fallback) {
    const f = String((row && row.form) || fallback || '').replace(/[^WDL]/g, '').slice(-5);
    if (!f) return null;
    const line = node('span', 'mt-form', ...Array.from(f, k => node('i', 'mt-' + k, {W:'승',D:'무',L:'패'}[k])));
    line.title = '최근 ' + f.length + '경기 · 오른쪽이 최신';
    return line;
  }
  function rate(row, field) {
    return row && row.played > 0 && row[field] != null && isFinite(row[field])
      ? (row[field] / row.played).toFixed(2) : '';
  }
  function team(side, name, row, away, fallback) {
    const stats = row && row.played > 0 ? [row.pos > 0 && row.pos + '위',
      row.points != null && row.points + '점'].filter(Boolean).join(' · ') : '';
    const logo = one(side, 'img');
    if (logo) {
      logo.onerror = () => logo.remove();
      if (logo.complete && !logo.naturalWidth) logo.hidden = true;
    }
    const info = div('', node('b', '', name || (away ? '상대' : '우리 팀')), stats && node('small', '', stats), form(row, fallback));
    return div('mt-team' + (away ? ' mt-away' : ''), !away && logo, info, away && logo);
  }

  // previewCard is home-first. Show the managed club first in ALL hero fields, including the score.
  function hero(src, d, g, P, folds) {
    const sides = many(src, '.pv .pv-side'), odds = one(src, '.preview .odds');
    const score = text(one(odds, '.omore b')).split('-');
    if (!g.home) { sides.reverse(); score.reverse(); }
    const mid = div('mt-mid');
    if (odds) {
      // These are matchOdds.xg/xga (already ours first), independent of the edition's label order.
      const xg = (odds.dataset.mdXg || '').split(' ');
      if (xg.length === 2 && xg.every(Boolean)) {
        const a = +xg[0], b = +xg[1], share = a + b > 0 ? Math.round(100 * a / (a + b)) : 50;
        const rail = div('mta-bal', node('i'), node('i'));
        rail.firstChild.style.width = share + '%';
        rail.title = '예상 득점 비율 · 우리 ' + share + '%';
        mid.append(key('예상 득점 (xG)'), div('mt-xg', node('b', '', xg[0]), rail, node('b', '', xg[1])));
      }
      if (score.length === 2) mid.append(div('mta-score', node('small', '', '가장 유력한 스코어'), node('b', '', score.join(' – '))));
      const detail = one(odds, '.odetail');
      if (detail) {
        const teams = [P.club, g.opp];
        if (!g.home) teams.reverse();
        folds.odds.append(div('mt-dim', '스코어 표기 순서　' + teams.join(' · ')),
          ...many(detail, ':scope > :not(summary)'));
      }
      many(odds, ':scope > .note').forEach(n => folds.odds.append(n));
    } else {
      mid.append(key('VS'));
      const reason = one(src, '.preview > .note');
      mid.append(node('small', '', text(reason) || (P.cup ? '컵 경기는 승부 예측을 제공하지 않아요.' : '승부 예측에 필요한 기록이 부족해요.')));
    }
    const top = one(src, '.gxp-mast');
    const meta = top && top.firstChild && top.firstChild.nodeType === 3 ? top.firstChild.nodeValue :
      [g.comp || (!P.cup && d.division),g.stage,String(g.date || '').slice(0,10).replace(/-/g,'.'),
        g.stadium || g.venue,g.home == null ? '' : g.home ? '홈' : '원정',text(one(src,'.gxp-old'))].filter(Boolean).join(' · ');
    const days = src.dataset.mdDays;
    const today = g.date && String(g.date).slice(0,10) === String(d.gameDate).slice(0,10);
    const when = days === '0' ? '오늘' : +days > 0 ? 'D-' + days : today ? '오늘' : '';
    const line = div('mt-top', when && node('b','mt-day',when), node('span','mt-meta',meta),
      action(one(src, '.preview [data-npopen]') || one(src, '.oc [data-npopen]')));
    const zone = div('mt-panel mt-hero',
      team(sides[0], P.club, P.me, false, d.status && d.status.form), mid,
      team(sides[1], g.opp, P.op, true));

    // A hubx placeholder is replaced in place. Its target stays live and the
    // fallback is still meaningful when the simulation has no result.
    const stake = one(src, '.hx-stk');
    const before=P.me && +P.me.played===0;
    const gap = !before && !P.cup && P.me && P.op && P.gap != null && Number.isFinite(P.gap);
    const statement = P.cup ? g.stage || g.comp || '컵 경기' :
      before ? '개막 전' : gap ? P.gap === 0 ? '승점 동률' : '승점 ' + P.gap + '점 ' + (+P.me.points > +P.op.points ? '앞섬' : '뒤짐') :
      '순위 자료 부족';
    const hint = P.cup ? '리그 승점에 반영되지 않아요.' : P.old ? '저장된 순위표 기준' :
      before ? '리그 첫 경기 후 비교해요.' : gap ? '경기 전 두 팀의 승점 차' : '순위표가 확인되면 두 팀의 승점을 비교해요.';
    const fallback = div('mt-impact', node('b','',statement), node('small','',hint));
    const strip = div('mt-panel mt-stake mta-stake', key('승점 차 · 경기 결과의 영향'), stake, fallback, one(src, '.hx-swing'));
    return [line, zone, strip];
  }
  function opposition(src, g, P, folds) {
    const block = one(src, '.gmd-opp'), r = P.op;
    const facts = many(block, '.oc-sw p:not(.oc-none)').map(p => {
      const good = !!p.closest('.good'), chunks = label(p).split(' · ');
      return [node('b', good ? 'mt-good' : 'mt-bad', good ? '강점' : '약점'),
        chunks.shift(), node('span', 'mt-dim', chunks.join(' · '))];
    });
    const men = many(block, '.oc-men > span').map(m => [text(one(m, 'b')), one(m, '.oc-rt')]);
    const last = String(r && r.form || '').replace(/[^WDL]/g, '').slice(-5);
    const formLabel = ['W','D','L'].map((k,i) => {
      const n = last.split(k).length - 1;
      return n ? n + ['승','무','패'][i] : '';
    }).filter(Boolean).join(' ');
    const grid = metrics([
      ['최근 ' + last.length + '경기', formLabel],
      ['경기당 득점', rate(r,'gf')], ['경기당 실점', rate(r,'ga')]]);
    const meetings = one(src, '.preview .h2h');
    const recent = (g.meetings || []).filter(m => m && m.gf != null && m.ga != null)
      .sort((a,b) => String(b.date).localeCompare(String(a.date)))[0];
    const recap = recent && '지난 맞대결 ' + [String(recent.date || '').slice(5,10).replace('-','.'),
      recent.home == null ? '' : recent.home ? '홈' : '원정', recent.gf + '–' + recent.ga,
      ({W:'승',D:'무',L:'패'})[recent.res]].filter(Boolean).join(' ');
    if (one(meetings, '.meet')) folds.map.append(meetings);
    many(block, ':scope > :not(h4,.oc,.oc-empty,.mod-wait)').forEach(n => {
      // The map has its own summary in the old card. Use one disclosure in the desk.
      if (n.matches('details.vz-om')) {
        const map = div('vz-om',node('b','',label(one(n,'summary'))),...many(n,':scope > :not(summary)'));
        folds.map.append(map);
      } else folds.map.append(n);
    });
    const source = one(block,'.oc-foot');
    if (source) {
      const copy = source.cloneNode(true);
      many(copy,'button').forEach(el => el.remove());
      const note = text(copy).replace(/\s*·\s*$/, '');
      if (note) folds.paper.append(node('small','mt-dim',note));
    }
    const stamp = one(block, '.ef-stale,.ef-fresh');
    const note = [P.old ? '저장 순위' : r && 'FM 순위표', men.length && '지난 맞대결', text(stamp)].filter(Boolean).join(' · ');
    // paper.oppCard may use a club's own weaker department as a fallback
    // even if that department is among the league leaders. Keep its original
    // wording and evidence together in the drilldown, distinct from league facts.
    const leagueFacts = facts.filter(row => !row[1].includes('상대적 약점'));
    const relative = facts.filter(row => row[1].includes('상대적 약점'));
    if (relative.length) {
      folds.map.append(node('h4','','상대 팀의 공격과 수비 순위 비교'),
        table(['구분','내용','근거'],relative,[]),
        node('p','mt-dim','상대적 약점은 이 팀의 두 순위 중 낮은 쪽이에요. 리그 평균을 웃돌 수도 있어요.'));
    }
    const factRows = table(['구분','내용','근거'],leagueFacts,[]);
    const threats = table(['주의할 선수','평점'],men,[1]);
    const body = card('','상대 분석',note,grid,factRows,threats) ||
      card('','상대 분석',note,div('mt-empty','이 상대의 리그 기록과 맞대결 자료가 없어요.'));
    body.classList.add('mt-opp');
    return body;
  }

  // Read the figures as displayed by GX7. The interactive report itself
  // moves intact into the disclosure, including the starters-only checkbox.
  function readySummary(ready, folds) {
    const report = one(ready,'.gr-wrap');
    if (!report) return null;
    const issues = many(report,'.gr-issue:not(.gr-head)');
    const kpis = many(report,'.gr-all .gx7-kpis > div');
    const pairs = [['결장 · 확인', issues.length + '명', issues.length ? 'mt-hot' : 'mt-good']];
    kpis.slice(1).forEach(row => pairs.push([text(one(row,'small')),text(one(row,'b'))]));
    const rows = issues.slice(0,3).map(row => {
      const cells = Array.from(row.children), name = one(row,'.gr-name');
      const why = one(name,'.gr-why');
      const player = one(name,'b') || (name && name.firstChild);
      const mark = node('span',why && why.classList.contains('gx7-down') ? 'mt-bad' : 'mt-hot',text(why));
      return [node('b','',text(player)),mark,text(cells[2]),text(cells[3])];
    });
    const low = many(report,'.gr-all .gr-low:not(.gr-head)');
    if (!rows.length) {
      low.slice(0,3).forEach(row => {
        const cells = row.children;
        rows.push([node('b','',text(one(row,'.gr-name'))),node('span','mt-hot','감각 70% 미만'),text(cells[6]),text(cells[4])]);
      });
    }
    const count = issues.length || low.length;
    const ledger = table(['선수','사유','컨디션','감각'],rows,[2,3]);
    if (ledger) ledger.classList.add('mt-flags');
    const note = count > rows.length ? '외 ' + (count-rows.length) + '명 · 출전 점검에서 전체 보기' :
      !kpis.length ? '경기 감각 자료가 없어요.' : !count ? '현재 결장 표시나 감각 70% 미만 선수가 없어요.' : '';
    const meta = one(ready,'.gr-meta');
    folds.readiness.append(div('gx7 gx7-ready',meta,report));
    return div('mt-quick',metrics(pairs),ledger,note && foot(note));
  }
  function preparation(src, d, folds) {
    const pc = one(src, '.pc-card');
    if (!pc) return null;
    const checks = one(pc, '.pc-s1'), comparison = one(pc, '.pc-s2');
    const avail = one(checks, '.pc-n'), sharp = many(checks, '.pc-shp .pc-out b[title]');
    const issues = one(checks, ':scope > .pc-out'), xi = one(comparison, '.pc-xi');
    const head = one(comparison,'.pc-k'), same = one(comparison,'.pc-same');
    const facts = [];
    if (avail && ((d.squad || []).length || issues)) {
      facts.push(['결장 · 주의', text(avail), avail.classList.contains('bad') ? 'mt-bad' : issues ? 'mt-hot' : 'mt-good']);
    }
    if (sharp.length) {
      const count = text(one(checks,'.pc-shk')).match(/(\d+)명/);
      facts.push(['경기 감각 70% 아래', count ? count[0] : sharp.length + '명', 'mt-hot']);
    }
    const diff = text(one(head,'.pc-n')), versus = text(head).includes('FM 명단') ? 'FM 명단' : '지난 경기';
    if (diff) facts.push([versus + ' 비교', diff]);
    const tactic = text(one(head,'em')).split(' · ')[0];
    if (tactic) facts.push(['연구실 전술', tactic]);
    const cells = many(xi, ':scope > span'), rows = [];
    for (let i = 4; i + 3 < cells.length; i += 4) {
      rows.push(cells.slice(i,i + 4));
    }
    const quick = [];
    if (issues) quick.push(issues);
    const low = one(checks, '.pc-shp .pc-out');
    if (low) quick.push(low);
    const basis = one(checks,'.pc-shk em');
    if (basis) folds.xi.append(div('mt-dim','경기 감각 · ' + text(basis)));
    // An installed GX7 may supply its own availability grid instead of pc-s1.
    const ready = one(pc, '.gx7-ready');
    if (ready) {
      const report = readySummary(ready,folds);
      if (report) quick.push(report);
    }
    const details = folds.xi;
    if (head) details.append(head);
    if (same) details.append(same);
    if (rows.length) details.append(table(['자리','야고비 XI','',versus],rows,[]));
    many(pc, '.pc-note,.pc-s3').forEach(n => {
      if (n.closest('.pc-s3') && !n.matches('.pc-s3')) return;
      if (n.closest('.pc-s1') && !(d.squad || []).length && !issues) return;
      details.append(n);
    });
    const summary = text(same).match(/(?:공통 선발|같은 자리) \d+명/);
    const lab = one(details,'[data-pclab]');
    const hint = !xi && !diff && lab ? '선발을 정하면 두 명단을 비교할 수 있어요.' : '';
    if (!facts.length && !quick.length && !hint && !summary) quick.push(div('mt-empty','선수단 자료가 아직 없어요.'));
    return card('','우리 준비','출전 결정은 FM에서', ...quick, metrics(facts),
      foot(summary && summary[0] || hint, lab && action(lab.cloneNode(true))));
  }
  function watch(src,d) {
    const box = one(src,'.fjp'), buttons = many(box,'[data-fjpick]');
    if (!buttons.length) return null;
    const headers = ['선수','골','도움','평점','선택'];
    const rows = div('mt-picks',div('mt-pick', ...headers.map(h => node('span','',h))));
    buttons.forEach(btn => {
      const name = btn.dataset.fjpick;
      const p = (d.squad || []).find(x => x && x.name && Y.cleanName(x.name) === name) || {};
      const val = x => x != null && isFinite(x) ? String(x) : '–';
      btn.title = name + ' · MOM 픽';
      btn.classList.add('mt-pick');
      const face = one(btn,'.fjp-f');
      btn.replaceChildren(node('span','mt-player',face,text(one(btn,'.fjp-t b')) || name),
        node('span','',val(p.goals)), node('span','',val(p.assists)),
        node('b','',p.rating > 0 ? Number(p.rating).toFixed(2) : '–'),one(btn,'em') || node('em','','찍기'));
      rows.append(btn);
    });
    const tip = text(one(box,'.fjp-h small'));
    const ms = many(box,'.fjp-x > span').map(label).filter(Boolean);
    box.replaceChildren(rows);
    box.title = tip;
    return card('주목','오늘 주목할 선수 · MOM 픽',tip.includes('지금까지') ? tip.split(' · ').pop() : '',box,foot(ms.join(' · ')));
  }
  function stories(src, folds) {
    const block = one(src,'.stx-dir');
    const rows = many(block,'.stx-row').map((r,i) => {
      const t = one(r,'.stx-t');
      return div('mt-story', node('strong','',i+1),t,one(r,'.stx-pw') && one(r,'.stx-pw').parentNode);
    });
    const voices = many(block,'.stx-vo > div');
    voices.forEach((v,i) => {
      const em = one(v,'em');
      if (em) em.remove();
      if (text(v)) (i ? folds.coach : folds.tomorrow).append(v);
    });
    many(block,':scope > :not(.stx-hd,.stx-rows,.stx-vo)').forEach(n => folds.tomorrow.append(n));
    return card('줄거리','오늘의 줄거리','',...rows);
  }
  function runIn(src,folds) {
    const games = many(src,'.hx-fx > div').slice(0,5);
    const actions = many(src,'.hx-act > button').map(action);
    if (!games.length) { folds.paper.append(...actions); return null; }
    const bar = div('mt-strip');
    bar.style.gridTemplateColumns = 'repeat(' + games.length + ',minmax(0,1fr))';
    games.forEach(game => {
      game.classList.add('mt-fixture');
      const when = one(game,'small'), who = one(game,'b'), chance = one(game,'em');
      if (when && who && chance) game.replaceChildren(node('b','',text(when)),text(who),node('small','',text(chance)));
      bar.append(game);
    });
    return card('남은 일정','앞으로 ' + games.length + '경기','상대와 경기 일정',
      bar,foot(text(one(src,'.hx-cap span')),...actions));
  }
  // pm-a-v1 (jacob 12-22 pick A): one broadcast-style preview sheet. Every figure below is read from data
  // the page already has (table rows, FM's registered XI, saved meetings, recent results).
  const fin = v => typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && v.trim() && isFinite(+v) ? +v : null;
  function standing(rows, row, field, low) {
    const v = fin(row[field]);
    if (v == null) return '';
    const set = rows.filter(r => r && r.played > 0 && fin(r[field]) != null);
    if (set.length < 4) return '';
    return set.filter(r => low ? fin(r[field]) < v : fin(r[field]) > v).length + 1 + '위';
  }
  function compare(d, g, P) {
    const me = P.me, op = P.op, rows = P.T || [];
    const paired = !P.cup && me && op && me.played > 0 && op.played > 0;
    // No shared table (a cup, another league): our own latest matches instead of one line in an empty box.
    const ours = paired ? [] : (d.recent || []).filter(r => r && !r.friendly && /^[WDL]$/.test(r.res) && fin(r.gf) != null && fin(r.ga) != null);
    if (ours.length > 2) {
      const line = (name, list) => {
        const n = k => list.filter(r => r.res === k).length, per = k => (list.reduce((s, r) => s + r[k], 0) / list.length).toFixed(1);
        return [name + ' ' + list.length + '경기', [[n('W'), '승'], [n('D'), '무'], [n('L'), '패']].filter(x => x[0]).map(x => x[0] + x[1]).join(' '), per('gf'), per('ga')];
      };
      const sets = [['최근', ours.slice(0, 5)], ['이 대회', ours.filter(r => r.comp === g.comp)], ['홈', ours.filter(r => r.home === true)], ['원정', ours.filter(r => r.home === false)]];
      return card('', '우리 기록', P.cup ? '상대와는 리그가 달라요' : '상대 기록은 없어요', table(['경기', '성적', '평균 득점', '평균 실점'], sets.filter(s => s[1].length).map(s => line(s[0], s[1])), [2, 3]));
    }
    if (!paired) return card('', '전력 비교', '', div('mt-empty', P.cup ? '컵 경기는 리그 기록을 나란히 놓지 않아요.' : '같은 리그의 두 팀 기록이 있을 때 비교해요.'));
    const body = div('mta-cmp');
    body.append(div('mta-cmp-h', node('b', '', P.club), node('b', '', g.opp)));
    [['승점', 'points', r => r.pos > 0 ? r.pos + '위' : ''], ['득점', 'gf', r => standing(rows, r, 'gf')],
      ['실점', 'ga', r => standing(rows, r, 'ga', true)], ['승리', 'won'], ['패배', 'lost']].forEach(([name, field, sub]) => {
      const a = fin(me[field]), b = fin(op[field]);
      if (a == null || b == null || a < 0 || b < 0) return;
      const top = Math.max(a, b, 1), bar = (v, cls) => { const r = div('mta-rail ' + cls, node('i')); r.firstChild.style.width = 100 * v / top + '%'; return r; };
      const fig = (v, r, cls) => div('mta-fig ' + cls, node('b', '', String(v)), sub && sub(r) ? node('small', '', sub(r)) : null);
      body.append(div('mta-dual', fig(a, me, 'us'), bar(a, 'us'), node('span', '', name), bar(b, 'op'), fig(b, op, 'op')));
    });
    const venue = g.home == null ? null : !!g.home;
    const mine = (d.recent || []).filter(r => r && r.league && !r.friendly && /^[WDL]$/.test(r.res) && (venue == null || r.home === venue));
    const tally = k => mine.filter(r => r.res === k).length;
    const record = mine.length ? [['W', '승'], ['D', '무'], ['L', '패']].map(([k, t]) => tally(k) ? tally(k) + t : '').filter(Boolean).join(' ') : '';
    const kp = metrics([
      [venue == null ? '우리 최근 리그 ' + mine.length + '경기' : '우리 최근 ' + (venue ? '홈 ' : '원정 ') + mine.length + '경기', record],
      ['경기당 득점', rate(me, 'gf') && rate(op, 'gf') ? rate(me, 'gf') + ' : ' + rate(op, 'gf') : ''],
      ['경기당 실점', rate(me, 'ga') && rate(op, 'ga') ? rate(me, 'ga') + ' : ' + rate(op, 'ga') : '']]);
    return card('', '전력 비교', P.old ? '저장된 순위표 기준' : '리그 누적 · 순위 포함', body, kp);
  }
  function surname(name) {
    const n = String(name || '').trim(), parts = n.split(/\s+/);
    return /[가-힣]/.test(n) || parts.length < 2 ? n : parts[parts.length - 1];
  }
  function lineup(d) {
    d = Y.xiNow(d);   // form-pc-v1: FM's tactics screen first, the season's most used eleven under its own name otherwise
    const fm = d.xiSrc === 'fm', title = fm ? '선발 배치' : '시즌 최다 선발';
    const list = (Array.isArray(d.lineup) ? d.lineup : []).filter(p => p && p.name).slice(0, 11);
    const hurt = (Array.isArray(d.squad) ? d.squad : []).filter(p => p && p.injured && p.name);
    const injured = p => hurt.some(q => p.id != null && q.id != null
      ? String(p.id) === String(q.id) : Y.cleanName(p.name) === Y.cleanName(q.name));
    for (const i of Array.isArray(d.injuries) ? d.injuries : []) {
      if (!i || !i.player) continue;
      const p = {name:i.player, id:i.playerId ?? i.id};
      if (!injured(p)) hurt.push(p);
    }
    const out = hurt.length ? div('mta-out', node('b', 'mt-bad', '부상 ' + hurt.length + '명'),
      hurt.slice(0, 3).map(p => surname(Y.cleanName ? Y.cleanName(p.name) : p.name)).join(' · ') + (hurt.length > 3 ? ' 외 ' + (hurt.length - 3) + '명' : '')) : null;
    // form-all-v1: the one shared layout, attacking right (left of FM's tactics screen = top); this card used to flip the sides
    // and centre every man who stood alone in his line.
    const spots = Y.xiAcross(list.filter(p => fin(p.line) != null));
    if (!spots.length) return card('', title, '', div('mt-empty', '선발 정보가 없어요.'), out);
    const pitch = div('mta-pitch');
    let missing = 0;
    spots.forEach(({ it: p, at, y }) => {
      const absent = p.injured || injured(p);
      if (absent) missing++;
      const mark = absent ? node('i', 'absent', '결장') : node('i', '', String(p.pos || '').replace(/[^A-Za-z]/g, '').slice(0, 3) || '·');
      const dot = div('mta-man', mark, node('span', '', surname(p.name) + (p.away ? ' (임대)' : '')));
      dot.style.left = 'clamp(46px,' + (7 + 86 * at).toFixed(1) + '%,100% - 46px)';
      dot.style.top = y + '%';
      dot.title = [p.pos, p.name, absent && '부상 결장'].filter(Boolean).join(' ');
      pitch.append(dot);
    });
    const panel = card('', title, fm && d.xiSay, pitch, out);
    if (missing) one(panel, '.mt-title b').after(node('span', 'mt-bad', '결장 ' + missing + '명'));
    if (d.formation) one(panel, '.mt-title').insertBefore(node('em', 'mta-tag', Y.formNow(d)), one(panel, '.mt-title small'));
    return panel;
  }
  function meetings(d, g) {
    const list = (Array.isArray(g.meetings) ? g.meetings : []).filter(m => m && fin(m.gf) != null && fin(m.ga) != null)
      .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
    if (!list.length) return card('', '맞대결', '', div('mt-empty', '확인된 맞대결이 없어요.'));
    const res = m => /^[WDL]$/.test(m.res) ? m.res : m.gf > m.ga ? 'W' : m.gf < m.ga ? 'L' : 'D';
    const count = k => list.filter(m => res(m) === k).length;
    const sum = f => list.reduce((t, m) => t + fin(m[f]), 0);
    const head = div('mta-tally', ...[['W', '승', 'mt-good'], ['D', '무', ''], ['L', '패', 'mt-bad']].map(([k, t, c]) =>
      div('', node('b', c, String(count(k))), node('small', '', t))), node('span', '', '득점 ' + sum('gf') + ' · 실점 ' + sum('ga')));
    const src = m => (m.logo ?? g.logo) != null && Y.logoSrc ? Y.logoSrc(m.logo ?? g.logo) : '';
    const row = m => {
      const logo = src(m), crest = logo ? node('img') : node('i', 'mta-nologo');
      if (logo) { crest.src = logo; crest.alt = ''; crest.onerror = () => crest.remove(); }
      const k = res(m);
      return div('mta-meet', node('time', '', String(m.date || '').slice(0, 10).replace(/-/g, '.')), crest,
        node('span', '', [m.home == null ? '' : m.home ? '홈' : '원정', m.opp || g.opp].filter(Boolean).join(' · ')),
        node('em', k === 'W' ? 'mt-good' : k === 'L' ? 'mt-bad' : 'mt-dim', {W:'승',D:'무',L:'패'}[k]), node('b', '', m.gf + ' – ' + m.ga));
    };
    // Few meetings: our latest results fill the rest of the box.
    const last = list.length > 2 ? [] : (Array.isArray(d.recent) ? d.recent : []).filter(m => m && m.opp && fin(m.gf) != null && fin(m.ga) != null)
      .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5 - list.length);
    return card('', '맞대결', '최근 ' + list.length + '경기 · 점수는 우리 팀 먼저', head, ...list.map(row),
      last.length ? node('h5', 'mta-sub', '우리 최근 경기') : null, ...last.map(row));
  }
  function briefing(story, run, folds) {
    const lines = many(story, '.mt-story'), strip = one(run, '.mt-strip');
    if (!lines.length && !strip) return null;
    lines.slice(3).forEach(n => folds.story.append(n));
    const count = strip ? strip.children.length : 0;
    return card('', '비서 브리핑', lines.length ? '오늘의 줄거리' : '', ...lines.slice(0, 3),
      strip && node('h5', 'mta-sub', '앞으로 ' + count + '경기'), strip, one(run, '.mt-foot'));
  }
  const titles = {readiness:'출전 점검 · 경기 감각',xi:'선발 비교 · 설명',odds:'확률 자세히',map:'지난 맞대결 상대 지도',
    schedule:'앞으로의 일정',picks:'주목할 선수 · MOM 픽',story:'오늘의 줄거리',
    paper:'기사 · 순위표',tomorrow:'내일 신문 1면',coach:'비서'};
  function sections(folds, initial, P) {
    const rail = div('mt-folds');
    Object.keys(titles).forEach(id => {
      const body = folds[id];
      if (!body.children.length) return;
      const item = node('details',id === 'paper' ? 'np1-fold' : '');
      let name = titles[id];
      if (id === 'paper' && (P.cup || !P.me || !P.op)) name = '기사';
      if (id === 'map') name = one(body,'h4') ? '상대 비교 · 맞대결' :
        one(body,'.vz-om,.vz-opp') ? '지난 맞대결 · 상대 지도' : '지난 맞대결';
      if (id === 'xi' && !one(body,'.pc-same,.pc-k')) name = '경기 전 확인 · 설명';
      if (id === 'schedule') name = '앞으로 ' + many(body,'.mt-fixture').length + '경기';
      // Only the six pre-existing preferences persist across visits.
      const k = ['odds','map','xi','paper','tomorrow','coach'].includes(id) ? 'yagobi.mdTidy.v1.' + id : null;
      item.dataset.mt = id;
      item.append(node('summary','',name),body);
      let open = initial && id === 'paper';
      try { if (k) open = open || localStorage.getItem(k) === '1'; } catch (_) {}
      if (open) item.open = true;
      if (k) item.addEventListener('toggle', () => {
        if (!item.isConnected) return;
        try { localStorage.setItem(k, item.open ? '1' : '0'); } catch (_) {}
      });
      rail.append(item);
    });
    // pm-a-v1: one tab row drives the same disclosures, so their listeners, saved state and lazy article stay as they were.
    const items = many(rail,':scope > details');
    if (items.length) {
      const bar = div('mta-tabs',node('span','','더 보기'));
      const sync = () => items.forEach((it,i) => {
        const b = bar.children[i+1];
        b.classList.toggle('on',it.open);
        b.setAttribute('aria-expanded',it.open ? 'true' : 'false');
      });
      items.forEach(it => {
        const b = node('button','',text(one(it,'summary')));
        b.type = 'button';
        b.addEventListener('click',() => {
          const next = !it.open;
          items.forEach(o => { if (o !== it && o.open) o.open = false; });
          it.open = next;
          sync();
        });
        it.addEventListener('toggle',sync);
        bar.append(b);
      });
      let seen = false;
      items.forEach(it => { if (it.open && seen) it.open = false; else if (it.open) seen = true; });
      rail.prepend(bar);
      sync();
    }
    return rail;
  }
  function render(src,d,P) {
    const g = d.next[0];
    const out = div('mdt mt2 mta'), folds = {};
    out.dataset.look = src.dataset.look || 'skin';
    Object.keys(titles).forEach(id => { folds[id] = div('mt-body mt-' + (id === 'story' ? 'story-list' : id === 'picks' ? 'watch' : id)); });
    const old = one(src,'.np1-fold');
    const [top,match,stake] = hero(src,d,g,P,folds);
    out.append(top,match,stake);
    const opp = opposition(src,g,P,folds), prep = preparation(src,d,folds);
    const team = prep || card('','우리 준비','',div('mt-empty','선수단 자료를 기다리고 있어요.'));
    team.classList.add('mt-prep');
    out.append(div('mt-row mta-row',compare(d,g,P),lineup(d),meetings(d,g)));
    // Preserve the underlying buttons, data attributes and listeners. Put each
    // heading in the summary instead of repeating it inside the disclosure.
    function moveCard(id, panel) {
      if (!panel) return;
      const note = one(panel,'.mt-title small');
      if (note) folds[id].append(note);
      folds[id].append(...many(panel,':scope > :not(.mt-title)'));
    }
    moveCard('picks',watch(src,d));
    const brief = briefing(stories(src,folds),runIn(src,folds),folds);
    out.append(div('mt-row mta-row',opp,team,brief));
    // Preserve newspaper copy, secondary previews, extra meetings, cup and broadcast-plugin content.
    if (old) {
      folds.paper.prepend(...many(src,'.gxp-art > :is(h2,p,.gxp-duel), [data-np1-article]'));
    } else {
      // Older Basic uses an eager article, including the remaining league fixtures and standings.
      folds.paper.prepend(...many(src,'.gxp-meta, .gxp-art > *'));
    }
    const bet = one(src,'[data-ybgo]');
    if (bet) {
      const count = text(one(bet,'b'));
      const route = text(one(bet,':scope > span:nth-child(2)'));
      bet.textContent = 'YagoBet' + (route ? ' · ' + route : count ? ' · ' + count : '');
      bet.className = 'mt-action';
      folds.paper.append(bet);
    }
    many(src,'.preview > :not(h3,.pv,.odds,.note,.h2h)').forEach(el => {
      if (el.matches('.pv-fj')) {
        const empty = one(el,'.h2h:not(:has(.meet))');
        if (empty) empty.remove();
        if (!one(el,':scope > :not(summary)')) return;
      }
      if (el.matches('.pk-x') && one(folds.xi,'.pk-x')) return;
      if (el.matches('.cmp,.cmp-note')) folds.paper.append(el);
      else (el.matches('.pv-fj,.exmatch') ? folds.map : folds.xi).append(el);
    });
    const rail = sections(folds,old && old.open,P);
    if (rail.childElementCount) out.append(rail);
    if (!document.getElementById('mdtidy-css')) {
      const style = node('style','',css);
      style.id = 'mdtidy-css';
      document.head.append(style);
    }
    src.replaceWith(out);
  }
  function apply(src,d,P) {
    if (src.__mdPending) return;
    if (!P) {
      const g = d.next[0], old = (d.table || []).length < 4 && d._tableOld && (d._tableShow || []).length >= 4;
      const rows = (old ? d._tableShow : d.table || []).filter(r => r && r.team);
      const me = rows.find(r => r.mine), op = rows.find(r => !r.mine && r.team === g.opp);
      P = {T:rows,me,op,old,cup:g.league === false,club:d.club || (me && me.team) || '우리'};
    }
    src.__mdPending = true;
    let observer, stop;
    const done = () => {
      if (observer) observer.disconnect();
      clearTimeout(stop);
      src.__mdPending = false;
    };
    function draw() {
      if (!src.isConnected || Y.state?.data?.liveMatch?.match?.live) { done(); return; }
      // modPiece may replace a placeholder with another lazy slot (plot → tale).
      if (one(src,'.mod-wait,[id^="plw"],[id^="gx-slot-"]')) return;
      done();
      try { render(src,d,P); } catch (e) { if (Y.diag) Y.diag('mdtidy',e); }
    }
    draw();
    if (src.__mdPending) {
      observer = new MutationObserver(draw);
      observer.observe(src,{subtree:true,childList:true});
      stop = setTimeout(done,5000);
    }
  }
  Y.mods.mdtidy = {apply};
})(window.YG);
