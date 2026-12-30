/* 야고비 6.0.1 · 클럽 데스크 8 (desk8-v1, 2026-12-10, jacob "첨부한 8개 화면 다 구현 · 최대한 이용하는 형태로")
 * jacob's design package (Yagobi_Claude_8_Screens) ported into the rooms that already hold the same job. No new tab, no new popup:
 *   01 이적시장 전력 보드   → already built as 이적시장 › 🧩 스쿼드 보강판 › 지금 시즌 (mod-nspnow: 주전·2번째·후보 3명 나란히 + 영입 가정). Nothing here.
 *   02 선수 커리어 카드     → card(d, p): 선수 창 › 커리어 맨 위. Front = FM face · back = 통산 출전, 시즌 장부 (시즌 + 구단 한 줄, 겹치면 한 번만), 100경기 패치.
 *   03 매치데이 오프닝      → opening(d, g): 매치데이 프로그램 안 ▶ 오프닝 (터널 → 대진 → 선발, 건너뛰기). FM 지금 선발이 없으면 대진까지만.
 *   04 성장 수첩 → youth(d): 육성 보드의 선수 요약과 성장 경로.
 *   05 시즌 연감 책장       → shelf(d, at): 명예의 전당 › 커리어 북 위 책장. 책등 = 시즌, 누르면 그 시즌 장으로 (mod-book 의 data-bkgo 그대로).
 *   06 교체 타이밍 보드     → live slot 'd8sub' (매치센터 경기 중, 접힘). 피치 위 · 벤치 체력 · 경고 비교, 교체안 담기 = 이 기기 메모만. FM 에는 아무것도 안 보냄.
 *   07 임대생 관찰실        → loan(d, key): 아카데미 › 임대 성적표 안. 점검 사이 출전 경기 막대 4칸 (모르면 '미확인', 0 은 0) + 점검 메모 저장.
 *   08 승격 경우의 수       → race(d, pick, fx, gid): 시즌 전망 › 만약에 계산기 아래. 승점만으로 확정 · 불가 · 동률 보류를 따져요 (남은 6경기 이하).
 * Read / guide only (NO FM COMMANDS). Numbers from what 야고비 already keeps (career model, youth track, table, live match).
 * Weight: lazy (loaded by the screens above when they open; in a live match once, for the slot). Photos live in mod-desk8art.js,
 * loaded only by the opening / the shelf, never in a match. Colours = theme tokens only, so every UI skin applies.
 */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || Y.mods.desk8)return;
var esc = Y.esc,S = Y.state;
function cn(n){return Y.cleanName ? Y.cleanName(n || ''):String(n || '').trim();}
function ln(n){return Y.lastName ? Y.lastName(n):String(n || '').split(' ').slice(-1)[0];}
function nm(v){return typeof v === 'number' && isFinite(v);}
function key(d){return Y.careerKey(d,'desk8');}
function store(d){var s = Y.loadJson(key(d),null);if(!s || typeof s !== 'object')s ={};['yp','ln','sub'].forEach(function(k){if(!s[k]|| typeof s[k]!== 'object')s[k]={};});return s;}
function put(d,s){try{return Y.saveJson(key(d),s)=== true;}catch(e){return false;}}
function face(id,name,cls){try{return Y.faceHtml(id,name,cls || 'face');}catch(e){return '';}}
function art(k){var A = Y.d8art;return A && A[k]? A[k]:'';}
  function needArt(done) { if (Y.d8art) return true; Y.loadMod('desk8art', done); return false; }
  function lbl(t) { return '<p class="d8-lb">' + esc(t) + '</p>'; }

  var CSS = '.d8-lb{margin:0 0 4px;font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--muted)}'
    + '.d8-btn{padding:5px 12px;border:1px solid var(--line);border-radius:7px;background:transparent;color:var(--ink);font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}.d8-btn:hover{border-color:var(--acc)}'
    + '.d8-btn.on{background:color-mix(in srgb,var(--acc) 20%,transparent);border-color:var(--acc)}.d8-btn.main{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#fff)}.d8-btn:focus-visible{outline:2px solid var(--acc);outline-offset:2px}'
    + '.d8-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.d8-note{font-size:12px;color:var(--muted);line-height:1.5;margin:6px 0 0}'
    // 02 card
    + '.d8c{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;margin:0 0 12px}.d8c-st{flex:1 0 180px;max-width:100%;display:grid;justify-items:center;gap:8px}.d8c-led{flex:999 1 300px}'
    + '.d8c-card{position:relative;width:172px;height:228px;border-radius:12px;padding:10px;border:5px double color-mix(in srgb,var(--acc) 70%,var(--line));background:linear-gradient(160deg,color-mix(in srgb,var(--acc) 30%,var(--soft)),var(--soft));display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;box-shadow:0 8px 20px rgba(0,0,0,.25)}'
    + '.d8c-card .face{width:104px;height:104px;border-radius:50%;margin-top:6px}.d8c-card b{display:block;font-size:15px;letter-spacing:.02em;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d8c-card small{display:block;font-size:12px;color:var(--muted)}'
    + '.d8c-card .d8c-no{position:absolute;top:8px;left:10px;font-size:20px;font-weight:900;color:var(--acc)}.d8c-big{font-size:46px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}.d8c-back{justify-content:center;gap:8px}'
    + '.d8c-led{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--soft);min-width:0}.d8c-led table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums;table-layout:fixed}'
    + '.d8c-led th,.d8c-led td{padding:4px 6px;border-bottom:1px solid var(--hair,var(--line));text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.d8c-led th:first-child,.d8c-led td:first-child,.d8c-led th:nth-child(2),.d8c-led td:nth-child(2){text-align:left}.d8c-led thead th{color:var(--muted);font-weight:700}'
    + '.d8c-led tr.ours td{font-weight:700}.d8c-scroll{max-height:196px;overflow:auto}.d8c-ft{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;font-size:13px}'
    + '.d8c-seal{display:inline-grid;place-items:center;width:62px;height:62px;border-radius:50%;border:3px double var(--acc);color:color-mix(in srgb,var(--acc) 70%,var(--ink));font-weight:900;font-size:13px;line-height:1.1;text-align:center;transform:rotate(-8deg)}.d8c-seal small{display:block;font-size:9.5px;font-weight:700}'
    
    // 03 opening
    + '.d8o{position:absolute;inset:0;z-index:40;isolation:isolate;display:flex;flex-direction:column;background:var(--bg);border-radius:inherit;overflow:hidden}'
    + '.d8o-scr{position:relative;flex:1;min-height:0;display:flex;align-items:flex-end;padding:28px 32px;background:center/cover no-repeat var(--soft)}.d8o-scr::before{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.78),rgba(0,0,0,.15) 65%)}'
    + '.d8o-cp{position:relative;color:#fff;max-width:62%}.d8o-cp small{font-size:13px;font-weight:800;letter-spacing:.08em;opacity:.85}.d8o-cp h2{margin:6px 0 0;font-size:clamp(26px,3.6vw,44px);line-height:1.12;letter-spacing:-.03em}.d8o-cp h2 em{display:block;font-style:normal;font-size:.5em;opacity:.8;margin:4px 0}'
    + '.d8o-vs{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:20px;width:100%;color:#fff;text-align:center}.d8o-vs .logo,.d8o-vs img{width:84px;height:84px;object-fit:contain;display:block;margin:0 auto}.d8o-vs b{display:block;font-size:clamp(20px,2.6vw,32px);margin-top:8px}.d8o-vs small{font-size:13px;opacity:.85}.d8o-vs i{font-style:normal;font-size:22px;font-weight:900;opacity:.8}'
    + '.d8o-xi{position:relative;margin-left:auto;width:min(340px,44%);aspect-ratio:3/4;border:2px solid rgba(255,255,255,.45);border-radius:6px;background:rgba(var(--uin10r, 10, 40, 24), .55)}.d8o-xi::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px solid rgba(255,255,255,.35)}'
    + '.d8o-m{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:2px;z-index:1}.d8o-m b{display:grid;place-items:center;min-width:28px;height:28px;padding:0 4px;border-radius:14px;background:var(--acc);color:var(--on-acc,#fff);font-size:12px;border:1.5px solid #fff}.d8o-m small{font-size:11px;color:#fff;background:rgba(0,0,0,.55);padding:0 4px;border-radius:3px;white-space:nowrap;max-width:84px;overflow:hidden;text-overflow:ellipsis}'
    + '.d8o-ft{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 16px;border-top:1px solid var(--line);background:var(--soft)}'
    // 04 youth
    + '.d8y{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px}.d8y-pg{border:1px solid var(--line);border-radius:10px;background:var(--soft);padding:12px 14px;min-width:0}'
    + '.d8y-hd{display:flex;align-items:center;gap:10px;margin-bottom:8px}.d8y-hd .face{width:52px;height:52px;border-radius:50%}.d8y-hd h3{margin:0;font-size:17px}.d8y-hd small{color:var(--muted);font-size:12px}'
    + '.d8y-t{width:100%;border-collapse:collapse;font-size:13px}.d8y-t th{width:64px;text-align:left;color:var(--muted);font-weight:700;padding:5px 0;vertical-align:top}.d8y-t td{padding:5px 0;border-bottom:1px solid var(--hair,var(--line))}'
    + '.d8y-cl{margin:8px 0;padding:8px 10px;border-left:3px solid var(--acc);background:color-mix(in srgb,var(--acc) 8%,transparent);font-size:13px}.d8y-cl b{display:block}.d8y-cl small,.d8l-c small,.d8b-p small,.d8b summary small{font-size:12px}.d8c-seal small{font-size:11px}'
    + '@media (max-width:820px){.d8y{grid-template-columns:1fr}}'
    // 05 shelf
    + '.d8s{display:flex;align-items:flex-end;gap:5px;overflow-x:auto;padding:10px 12px 0;margin:0 0 10px;border-bottom:6px solid color-mix(in srgb,var(--acc) 45%,var(--line));min-height:112px}'
    + '.d8s button{flex:none;width:34px;height:96px;border:1px solid rgba(0,0,0,.25);border-radius:4px 4px 0 0;cursor:pointer;color:var(--ink);font:inherit;font-size:12px;font-weight:800;writing-mode:vertical-rl;padding:6px 0;background:linear-gradient(90deg,rgba(0,0,0,.12),transparent 30%,rgba(255,255,255,.06) 70%,rgba(0,0,0,.12)),var(--soft)}'
    + '.d8s button.t1{height:104px;background-color:color-mix(in srgb,var(--acc) 34%,var(--soft))}.d8s button.t2{height:88px}.d8s button.on{outline:2px solid var(--acc);outline-offset:1px;transform:translateY(-4px)}.d8s button i{font-style:normal;writing-mode:horizontal-tb;display:block;font-size:12px;margin-top:3px}'
    + '.d8s-key{font-size:12px;color:var(--muted);margin:-4px 0 10px}'
    // 06 subs
    + '.d8b summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700}.d8b summary::-webkit-details-marker{display:none}.d8b summary small{color:var(--muted);font-weight:600}'
    + '.d8b-g{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}.d8b-g>.d8b-bx{flex:1 1 180px}.d8b-g>.d8b-pv{flex:1 1 100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px}.d8b-pv .d8-lb{flex:1 1 100%}.d8b-pv .d8-note{flex:1 1 100%;margin:0}.d8b-bx{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--soft);min-width:0}'
    + '.d8b-p{display:flex;align-items:center;gap:6px;width:100%;padding:4px 6px;margin:2px 0;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--ink);font:inherit;font-size:13px;cursor:pointer;text-align:left}.d8b-p.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,transparent)}'
    + '.d8b-p span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d8b-p em{font-style:normal;font-variant-numeric:tabular-nums;font-weight:800}.d8b-p em.lo{color:var(--bad)}.d8b-p em.mid{color:var(--warn)}.d8b-y{display:inline-block;width:8px;height:11px;border-radius:2px;background:var(--uic3_17_1, #f5c542);flex:none}'
    + '.d8b-big{font-size:28px;font-weight:900;font-variant-numeric:tabular-nums}.d8b-arw{font-size:15px;font-weight:800;margin:4px 0}.d8b-q{margin-top:6px;font-size:13px;color:var(--win)}'
    
    // 07 loans
    + '.d8l{margin-top:12px;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px}.d8l-bars{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-items:end}'
    + '.d8l-c{display:grid;gap:4px;text-align:center;font-size:12px}.d8l-c b{font-size:13px}.d8l-c b.unk{color:var(--muted);font-weight:600}.d8l-tr{height:84px;display:flex;align-items:flex-end;border-radius:6px;background:color-mix(in srgb,var(--line) 45%,transparent);overflow:hidden}.d8l-tr i{display:block;width:100%;background:var(--acc)}.d8l-c small{color:var(--muted)}'
    + '.d8l textarea{width:100%;min-height:64px;box-sizing:border-box;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);font:inherit;font-size:13px;resize:vertical}'
    + '.d8l-card{position:relative}.d8l-ph{position:absolute;top:12px;right:14px;width:120px;height:76px;border-radius:8px;background:center/cover no-repeat;opacity:.9}.d8l-card h3{padding-right:136px}'
    + '@media (max-width:820px){.d8l{grid-template-columns:1fr}}'
    // 11 passport · 12 kits
    + '.d8p-f{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--muted)}.d8p-f select{padding:4px 8px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink);font:inherit;font-size:13px;max-width:220px}'
    + '.d8p-g{display:grid;grid-template-columns:minmax(200px,.8fr) minmax(0,1.6fr);gap:14px;margin-top:10px;align-items:start}.d8p-ls{max-height:330px;overflow:auto;display:grid;gap:4px;padding-right:4px}'
    + '.d8p-li{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 10px;border:1px dashed var(--line);border-radius:8px;background:var(--soft);color:var(--ink);font:inherit;font-size:13px;cursor:pointer;text-align:left}.d8p-li b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d8p-li span{color:var(--muted);font-variant-numeric:tabular-nums}.d8p-li.on{border-style:solid;border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,var(--soft))}'
    + '.d8p-li em,.d8p-ts b{font-style:normal;font-weight:800;font-variant-numeric:tabular-nums}.rW{color:var(--win)}.rL{color:var(--bad)}.rD{color:var(--muted)}'
    + '.d8p-tk{display:flex;align-items:stretch;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:linear-gradient(120deg,color-mix(in srgb,var(--acc) 22%,var(--soft)),var(--soft) 60%)}.d8p-tm{flex:1;padding:14px 18px;min-width:0}.d8p-tm h3{margin:2px 0;font-size:22px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d8p-tm p{margin:0;color:var(--muted);font-size:13px}'
    + '.d8p-ts{flex:none;width:130px;display:grid;place-content:center;justify-items:center;gap:2px;border-left:2px dashed var(--line)}.d8p-ts b{font-size:30px}.d8p-ts small{color:var(--muted);font-size:12px}'
    + '.d8p-sts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:10px}.d8p-st{border:2px solid color-mix(in srgb,var(--acc) 55%,var(--line));border-radius:50% 50% 12px 12px/30% 30% 12px 12px;padding:10px 8px;text-align:center;display:grid;gap:2px;min-width:0}.d8p-st small{font-size:12px;color:var(--muted);font-weight:700}.d8p-st b{font-size:14px}.d8p-st em{font-style:normal;font-size:12px;color:var(--muted)}.d8p-st.win{border-color:var(--win)}.d8p-st.none{opacity:.55;border-style:dashed}'
    + '@media (max-width:980px){.d8p-g{grid-template-columns:1fr}.d8p-sts{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.d8k-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:12px 0 4px}.d8k-c{display:grid;grid-template-columns:100%;justify-items:center;gap:6px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--soft);text-align:center;min-width:0}'
    + '.d8k-img{width:100%;height:200px;display:grid;place-items:center;border-radius:8px;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--acc) 14%,transparent),transparent 70%)}.d8k-img img{max-width:100%;max-height:196px;object-fit:contain}.d8k-img span{font-size:54px;opacity:.35}'
    + '.d8k-up{display:inline-block}.d8k-fx{margin:2px 0 0;font-size:13px;overflow-wrap:anywhere}.d8k-fx.none{color:var(--muted)}.d8k-c .d8p-f select{max-width:100%}.d8k-c .d8p-f{flex-direction:column;align-items:stretch;width:100%}'
    + '@media (max-width:760px){.d8k-g{grid-template-columns:1fr}}'
    // 13 bench ⇄
    + '.mtc-bn.d8bn{grid-template-columns:46px 24px minmax(0,1fr) auto auto 26px}.d8-bp{width:26px;height:24px;padding:0;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:13px;line-height:1;cursor:pointer}.d8-bp:hover,.d8-bp:focus-visible{border-color:var(--acc);color:var(--acc)}'
    // 08 race
    + '.d8r{max-width:760px;margin-top:12px;border-top:1px solid var(--line);padding-top:10px}.d8r-hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.d8r-hd h4{margin:0;font-size:14px}.d8r-hd small{color:var(--muted);font-size:12px}'
    + '.d8r-v{margin:8px 0;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--soft);font-size:14px}.d8r-v b{display:block;font-size:16px}.d8r-v.ok{border-color:var(--win)}.d8r-v.no{border-color:var(--bad)}.d8r-v.hold{border-color:var(--warn)}'
    + '.d8r table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.d8r th,.d8r td{padding:4px 6px;border-bottom:1px solid var(--hair,var(--line));text-align:right}.d8r th:nth-child(2),.d8r td:nth-child(2){text-align:left}.d8r thead th{color:var(--muted);font-weight:700}.d8r tr.me td{font-weight:800;background:color-mix(in srgb,var(--acc) 12%,transparent)}.d8r tr.cut td{border-bottom:2px solid var(--acc)}';
  // desk-tidy · scoped to the match desk and its two inserts. No new startup request.
  CSS += "/* Calm plates on this desk only. Preserve the skin fonts, pitch artwork and event colours. */"
    + "#view-game .mtc-desk.d98{--d-ink:#edf6f1;--d-mid:#b3c7bd;--d-bg:#131b18;--d-line:#293c33;--d-alt:#1b2923;--d-green:#7bdfb1;--d-chip:#224b3b;--d-gold:#ffd177;--d-bad:#ff978f;--d-home:var(--sbhb,#488bea);--d-away:var(--sbab,#d4ae65);--d-gap:10px;gap:var(--d-gap);font-variant-numeric:tabular-nums}"
    + "html[data-theme=\"light\"] #view-game .mtc-desk.d98{--d-ink:#112c22;--d-mid:#445f53;--d-bg:#fff;--d-alt:#edf5f1;--d-line:#c7dcd1;--d-green:#086340;--d-chip:#d2f0e0;--d-gold:#82500b;--d-bad:#a62322}"
    + "#view-game .d98 .dk-col{gap:var(--d-gap)}"
    + "#view-game .d98 .dk-pair{gap:var(--d-gap);grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr)}"
    + "#view-game .d98 .dk-pair.one,#view-game .d98.mcl-pitch .dk-pair{grid-template-columns:minmax(0,1fr)}"
    + "@media(min-width:1220px){"
    + "#view-game .d98:not(.nochat):not(.mcl-pitch):not(.mcl-grid){grid-template-columns:minmax(0,.92fr) minmax(0,1.15fr) minmax(0,1.1fr);grid-template-areas:'d b c'}"
    + "}"
    + "@media(min-width:1220px) and (max-width:1499px){"
    + "#view-game .d98:not(.nochat):not(.mcl-pitch):not(.mcl-grid){grid-template-areas:'d b c';grid-template-columns:minmax(0,.91fr) minmax(0,1.18fr) minmax(0,1.06fr)}"
    + "#view-game .d98:not(.mcl-pitch):not(.mcl-grid) .dk-b{display:flex;align-items:flex-start}"
    + "}"
    + "@media(max-width:1219px){"
    + "#view-game .d98:not(.nochat){grid-template-areas:'b b' 'd c'}"
    + "#view-game .d98 .dk-b{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}"
    + "}"
    + "@media(max-width:999px){"
    + "#view-game .d98:not(.nochat){grid-template-columns:minmax(0,1fr);grid-template-areas:'b' 'c' 'd'}"
    + "#view-game .d98 .dk-b{display:flex;align-items:flex-start}"
    + "}"
    + "@media(max-width:590px){#view-game .d98 .dk-pair{grid-template-columns:minmax(0,1fr)}}"
    + "#view-game .d98 :is(.dk-card,.dk-ltab){--acc:var(--d-green);--acc-t:var(--d-green);--acc-rgb:74,187,142;--line:var(--d-line);--ink:var(--d-ink);--muted:var(--d-mid);--faint:var(--d-mid);--panel:var(--d-bg);--soft:var(--d-alt);color:var(--d-ink)}"
    + "#view-game .d98 .dk-card{padding:11px 13px;border:1px solid var(--d-line);background:var(--d-bg);border-radius:9px;box-shadow:none}"
    + "#view-game .d98 .dk-pair .dk-card{padding:11px}"
    + "#view-game .d98 .dk-card h4,#view-game .d98 .mxg-h{font-size:14px;line-height:20px;letter-spacing:0;color:var(--d-ink);background:none;padding:0;margin:0 0 8px}"
    + "#view-game .d98 .dk-card :is(h4 small,.mxg-h small,.pp-tools small,.mtc-ev small,.pp-oh em,.pp-oh small,.mtc-bench h5 small,.d8b small){color:var(--d-mid)}"
    + "#view-game .d98 :is(.mxg-h small,.mtc-lv,.mtc-vw button,.pp-tools small,.pp-mks i,.pp-oh small,.pp-oh em,h5 small,.dk-new,.d8b small,.d8-lb,.msr2-r.lb em,.msr2-h small,.msr2-t button,.msr2-r u,.msr2-r>i,.pp-bt,.pp-t th,.pp-t .c-pos,.mtc-ev small,.mtc-ev em,.mtc-bn .ps,.dk-co em,.dk-co i){font-size:12px!important}"
    + "#view-game .d98 .dk-ltab{margin:0;gap:4px;padding:3px;width:100%;border:1px solid var(--d-line);border-radius:9px;background:var(--d-bg)}"
    + "#view-game .d98 .dk-ltab button{border:none;border-radius:6px;color:var(--d-mid);font-size:13px;flex:1 1 auto;background:none;padding:6px 4px;line-height:18px}"
    + "#view-game .d98 :is(.dk-ltab button,.mtc-vw button,.msr2-t button,.d8b-p):is(.on,:hover){color:var(--d-green)!important;background:var(--d-chip)!important}"
    + "#view-game .d98 .dk-new{background:var(--d-green);color:var(--d-bg)}"
    + "#view-game .d98 .gm-sc .gm-s{padding-block:4px}"
    + "#view-game .d98 .dk-brief98{display:grid;grid-template-columns:minmax(80px,1.05fr) repeat(2,minmax(0,1fr));align-items:center;text-align:center;font-size:13px;line-height:19px;gap:0 6px}"
    + "#view-game .d98 .dk-brief98>:nth-child(3n+1){text-align:left}"
    + "#view-game .d98 .dk-brief98>strong,#view-game .d98 .dk-brief98>span{color:var(--d-mid);font-size:12px}"
    + "#view-game .d98 .dk-brief98>b{font-size:15px}"
    + "#view-game .d98 .dk-brief98>:first-child{font-size:14px}"
    + "#view-game .d98 .dk-brief98>:nth-child(n+4){border-top:1px solid var(--d-line);padding-top:9px;margin-top:9px}"
    + "#view-game .d98 .dk-brief98 div span{color:var(--d-gold);display:block;overflow-wrap:anywhere;font-weight:600}"
    + "#view-game .d98 .dk-brief98 div span:before{display:inline-block;content:\"\";width:7px;height:10px;background:#f5c14c;border-radius:1px;margin-right:6px}"
    + "#view-game .d98 .dk-card:has(.d8b),#view-game .d98 .dk-card:has(.d98-race){padding-block:7px}"
    + "#view-game .d98 .d8b summary{min-height:28px;flex-wrap:wrap;gap:4px 8px;color:var(--d-ink)}"
    + "#view-game .d98 .d8b summary b{margin-left:auto;font-size:12px;color:var(--d-green)}"
    + "#view-game .d98 .d8b-g{grid-template-columns:repeat(2,minmax(0,1fr))}"
    + "#view-game .d98 .d8b-pv{grid-column:1/-1}"
    + "#view-game .d98 .d8b-p{padding-inline:5px}"
    + "#view-game .d98 .d8b-p span{white-space:normal;overflow-wrap:anywhere}"
    + "#view-game .d98 .d8b .d8-btn.main{color:var(--d-bg)}"
    + "/* Same home/away orientation and leading-side semantics as mcSplitRow, including fouls. */"
    + "#view-game .d98 .mtc-bars .mtc-bar.sp{grid-template-columns:minmax(36px,auto) minmax(0,1fr) minmax(36px,auto);column-gap:3px;row-gap:4px;padding:5px 0;line-height:17px}"
    + "#view-game .d98 .mtc-bar.sp .spb{height:6px;border-radius:2px;background:var(--d-alt);overflow:hidden}"
    + "#view-game .d98 .mtc-bar.sp .spb i.h{background:var(--d-home)!important}"
    + "#view-game .d98 .mtc-bar.sp .spb i.a{background:var(--d-away)!important}"
    + "#view-game .d98 .mtc-bar.sp .spb i{opacity:1!important}"
    + "#view-game .d98 .mtc-bar.sp .mlead.h~.spb i.a,#view-game .d98 .mtc-bar.sp .mlead.a~.spb i.h{opacity:.52!important}"
    + "#view-game .d98 .mtc-bar.sp :is(em,b:not(.mlead)){color:var(--d-mid)!important;opacity:1}"
    + "#view-game .d98 .mtc-bar.sp b.mlead{color:var(--d-ink)!important}"
    + "#view-game .d98 .mtc-bhd b.h{border-color:var(--d-home)!important}"
    + "#view-game .d98 .mtc-bhd b.a{border-color:var(--d-away)!important}"
    + "#view-game .d98 .mtc-bhd b{max-width:49%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "#view-game .d98 .dk-col .shp6 .mxg-h{display:grid;gap:2px}"
    + "#view-game .d98 .dk-col .shp6 .mxg-h small{margin:0}"
    + "#view-game .d98 .zt td,#view-game .d98 .zt th{height:29px}"
    + "#view-game .d98 .zt .d98-gap td{text-align:center;color:var(--d-mid);font-size:12px;opacity:1}"
    + "#view-game .d98 .zt th,#view-game .d98 .zt tr.cur,#view-game .d98 .bc.u{background:var(--d-alt)}"
    + "#view-game .d98 .zt .zt-pb{background:#46565e;color:#fff}"
    + "#view-game .d98 .zt .zt-pb i{background:#216548;color:#fff}"
    + "#view-game .d98 .zt .zt-pb u{color:white}"
    + "#view-game .d98 :is(.zt b.u,.zt .cur .t,.zt-say.u,.mxg-h .us,.bc-f .u,.mtc-ev.us span>b){color:var(--d-green)!important}"
    + "#view-game .d98 .bc.u .x i{background:var(--d-green)}"
    + "#view-game .d98 .mtc-tl{max-height:216px;gap:0;overflow-y:auto;scroll-snap-type:y proximity;margin:0}"
    + "#view-game .d98 .mtc-tl .mtc-ev{min-height:27px;line-height:19px;padding:3px 1px;scroll-snap-align:start;margin:0;border-color:var(--d-line);font-size:13px}"
    + "#view-game .d98 .mtc-ev>b{color:var(--d-mid)}"
    + "#view-game .d98 .mtc-ev>span{min-width:0;white-space:normal;overflow-wrap:anywhere}"
    + "#view-game .d98 .d98-race{display:flex;align-items:center;gap:10px;width:100%;padding:6px 0;cursor:pointer;font:inherit;font-size:14px;font-weight:700;line-height:18px;color:var(--d-ink);background:none;border:0;white-space:nowrap}"
    + "#view-game .d98 .d98-race span{min-width:0;margin-left:auto;overflow:hidden;text-overflow:ellipsis;font-size:13px;font-weight:600;color:var(--d-mid)}"
    + "#view-game .d98 .d98-race:after{content:'▾';color:var(--d-green)}"
    + "#view-game .d98 .d98-race[aria-expanded=true]:after{content:'▴'}"
    + "#view-game .d98 .msr2{margin-top:8px}"
    + "#view-game .d98 .dk-msum{margin:0 0 5px;background:var(--d-alt);padding:7px 11px;color:var(--d-mid);gap:16px}"
    + "#view-game .d98 .dk-msum:empty{display:none}"
    + "#view-game .d98 .dk-msum b{color:var(--d-ink)}"
    + "#view-game .d98 .dk-men .pp-t tbody tr:nth-child(even){background:var(--d-alt)}"
    + "#view-game .d98 .dk-men .pp-t :is(td,th){height:27px;padding-block:3px;line-height:18px}"
    + "#view-game .d98 .dk-men :is(.pp-t .pp-ft.r b,.pp-sb.off,.pp-rt.lo,.mtc-lv){color:var(--d-bad)}"
    + "#view-game .d98 .dk-men .pp-t tr.gone td{opacity:.92;color:var(--d-mid)}"
    + "#view-game .d98 .dk-men .pp-mks i{line-height:15px;min-width:14px}"
    + "#view-game .d98 .mtc-bench{margin-top:6px;padding-top:7px}"
    + "#view-game .d98 .mtc-bench .mtc-bn{padding-block:2px;min-height:29px}"
    + "#view-game .d98 .mtc-bench .mtc-bn .mid{color:var(--d-gold)}"
    + "#view-game .d98 .mtc-bench .mtc-bn b{min-width:0;white-space:normal;overflow-wrap:anywhere}"
    + "body.v6 .sbh-co .co-cat{font-size:12px}"
    + "body.v6 #sbSlim .sbh-co{padding-right:38px}"
    + "#view-game .d98 .dk-brief98 b small{margin-top:2px;display:block;color:var(--d-mid);font-size:12px;font-weight:500}"
    + "#view-game .d98 .dk-card .mtc-slot.w-stats:has([data-slot=\"d8sub\"]:only-child){margin:0;padding:0}"
    + "#view-game .d98 .dk-col .d8b summary{min-height:32px}"
    + "#view-game .d98 .pp-t :is(.pp-sb.on,.pp-rt.ok){color:var(--d-green)}"
    + "#view-game .d98 .pp-t .pp-rt.ok.fr8{color:white;background:#197240}"
    + "#view-game .d98 .dk-col .bc .x b{color:var(--d-ink)}"
    + "#view-game .d98 .bc-w .bc-l{gap:5px}"
    + "#view-game .d98 .bc-w .bc{padding-block:6px}"
    + "#view-game .d98 .dk-col .mxg-h .them{color:var(--d-mid);opacity:1}"
    + "#view-game .d98 .dk-col .dk-oth .gm-s em{color:var(--d-bad)}"
    + "#view-game .d98 .dk-col .pp-t .pp-mks{gap:3px}"
    + "#view-game .d98 .dk-brief98 div span:before{border:1px solid #9c710a}"
    + "#view-game .d98 .dk-brief98 b small{white-space:nowrap}"
    + "#view-game .d98 .zt .zt-pb{min-width:66px}"
    + "#view-game .d98 .zt .zt-pb i,#view-game .d98 .zt .zt-pb u{font-size:12px}"
    + "#view-game .d98 .mtc-ev small{opacity:1}"
    + "#view-game .d98 .dk-col .msr2-h{flex-wrap:wrap}"
    + "#view-game .d98 .dk-col .msr2-h small{white-space:normal}"
    + "#view-game .d98 .dk-col .msr2-r.lb{border-color:var(--d-line)}"
    + "#view-game .d98 .d98-race:hover{color:var(--d-green)}"
    + "html[data-theme=\"light\"] #view-game .d98 .pp-t :is(.pp-ft.y b,.pp-ft.o b,.pp-ft.m b,.mid){color:var(--d-gold)}"
    + "html[data-theme=\"light\"] #view-game .d98 .pp-t :is(.pp-ft.g b,.pp-ft.h b){color:var(--d-green)}"
    + "@media(min-width:1220px){#view-game .d98 .dk-d>.dk-card:has(>.dk-brief98):not(:has(.dk-brief98 div span+span)){display:flex;flex-direction:column;justify-content:center;flex:1 0 auto;max-height:175px}}"
    + "#view-game .d98 .dk-d .fc :is(.fc-live,.fc-bd,.fc-ft span,.fc-ft b){font-size:12px!important}"
    + "#view-game .d98 .d98-watch summary{color:var(--d-green);cursor:pointer;font-weight:700;line-height:26px;font-size:13px}"
    + "#view-game .d98 .d98-watch .mtc-subh{display:none}"
    + "#view-game .d98 .d98-watch .mtc-subl{margin:6px 0}"
    + "/* Keep team names legible on a league desk with all nine columns. */"
    + "#view-game .d98 .gm-race.full{container-type:inline-size}"
    + "#view-game .d98 .gm-race.full .gm-rr>span{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:16px}"
    + "#view-game .d98 .gm-race.full .gm-rr.gr-hd{font-size:12px}"
    + "#view-game .d98 .gr-sw button.on{color:var(--d-green);background:var(--d-chip)}"
    + "@container (max-width:440px){"
    + "#view-game .d98 .gm-race.full .gm-rr{column-gap:3px;padding-inline:4px;grid-template-columns:19px 24px 19px minmax(0,1fr) 38px 24px 54px 29px 27px}"
    + "#view-game .d98 .gm-race.full .gm-rr img{width:18px;height:18px}"
    + "}"
    + "@container (max-width:350px){"
    + "#view-game .d98 .gm-race.full .gm-rr{grid-template-columns:18px 23px 16px minmax(0,1fr) 35px 24px 49px 27px 25px;column-gap:2px;padding-inline:2px;font-size:12px}"
    + "#view-game .d98 .gm-race.full .gm-rr img{width:15px;height:15px}"
    + "#view-game .d98 .gm-race.full>h4{flex-wrap:wrap}"
    + "}"
    + "#view-game .d98 .zt-w .mxg-h .them:before{content:\" : \";margin-right:3px}"
    + "#view-game .d98 .d98-race:focus-visible,#view-game .d98 summary:focus-visible{outline:2px solid var(--d-green);outline-offset:2px}"
    + "/* Keep the rating and name level even when a substitute has a third line. */"
    + "#view-game .dk-wslot .shp6 .shp-p{min-height:var(--pitch-h,320px);container-type:inline-size}"
    + "#view-game .dk-wslot .shp6 .mx-p{width:min(92px,calc(var(--lane,33%) - 3px));grid-template-columns:minmax(0,1fr);grid-template-rows:17px 17px;gap:1px}"
    + "#view-game .dk-wslot .shp6 .mx-f{display:grid;place-items:center;max-width:100%;min-width:0}"
    + "#view-game .dk-wslot .shp6 .mx-r{font-size:12px;line-height:15px;padding:1px 2px;max-width:100%;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis}"
    + "#view-game .dk-wslot .shp6 .mx-t{box-sizing:border-box;padding:0 2px;min-width:0;max-width:100%;display:block;overflow:hidden;border-radius:4px}"
    + "#view-game .dk-wslot .shp6 .mx-t>b{min-width:0;max-width:100%;font-size:12px;line-height:16px;font-weight:650;color:white}"
    + "#view-game .dk-wslot .shp6 .mx-p[data-on]::after{content:'↗' attr(data-on);position:absolute;top:calc(100% + 1px);max-width:100%;overflow:hidden;font-size:12px;line-height:15px;border-radius:4px;color:#e9fff0;background:#124531}"
    + "@container (min-width:235px){#view-game .dk-wslot .shp6 .mx-r.t-star:after{content:'★'}}"
    + "/* Only the two live desk inserts. The flow heading already carries the full explanation. */"
    + "body.v6 .sbh-fl.l>.mfl-cap{display:none}"
    + "body.v6 .sbh-fl.l>.mfl{position:relative;grid-template-columns:minmax(0,1fr);--acc:#63dbab;--acc-rgb:99,219,171;--acc-t:#77e6bc}"
    + "body.v6 .sbh-fl.l>.mfl .mfl-side{position:absolute;right:0;bottom:calc(100% + 6px);display:flex;gap:9px;padding:0;font-size:12px}"
    + "body.v6 .sbh-fl.l .mfl-side span{display:flex}"
    + "body.v6 .sbh-fl.l .mfl-side .us:before{content:\"↑ \"}"
    + "body.v6 .sbh-fl.l .mfl-side .them:before{content:\"↓ \"}"
    + "body.v6 .sbh-fl.l .mfl-plot :is(.mk,.mk small,.now em,u),body.v6 .sbh-fl.r :is(.msl,.msl b,.msl .tg,.msl-rule,.mtc-subh small){font-size:12px!important}"
    + "body.v6 .sbh-fl.l .mfl-plot .now.late em{left:auto;right:12px}"
    + "body.v6 .sbh-fl.l .mfl-plot .now em{top:21%;background:#a63838}"
    + "body.v6 .sbh-fl.l .mfl-plot u:nth-last-of-type(2){transform:translateX(-75%)}"
    + "body.v6 .sbh-fl.r :is(.mtc-subl,.mtc-subh){gap:3px;line-height:16px}"
    + "body.v6 .sbh-fl.r .mtc-subh{margin:0 0 5px;flex-wrap:wrap}"
    + "body.v6 .sbh-fl.r .dk-xgl{gap:5px;padding-inline:2px;font-size:12px}"
    + "body.v6 .sbh-fl.r .msl{padding-inline:5px;gap:5px}"
    + "body.v6 .sbh-fl.r .msl>b{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}"
    + "body.v6 .sbh-main .sbh-fl.r .msl .why{flex:1 0 auto}"
    + "body.v6 .sbh-fl.r .msl .tg{padding:0 5px}"
    + "body.v6 .sbh-main .sbh-fl.r .msl .msl-crit{display:none}"
    + "body.v6 .sbh-main .sbh-fl :is(h4,.mfl-side .them,.mfl-plot u,.dk-xgl span,.dk-xgl em,.msl .tg:not(.on)){color:#c4d5ce}"
    + "/* 밝은 두 테마 (깔끔 화이트 · 감독 수첩): 책상 초록 대신 테마 색, 휘지 않는 순위 띠, 어두운 판에 맞춘 흐린 글자 되돌리기. */"
    + "body.own-shell #view-game#view-game .mtc-desk.d98{--d-ink:var(--ink);--d-mid:var(--muted);--d-bg:#fff;--d-alt:var(--oslt);--d-line:var(--line);--d-green:var(--acc);--d-chip:color-mix(in srgb,var(--acc) 11%,#fff);--d-bad:var(--bad)}"
    + "body.own-shell{--oslt:color-mix(in srgb,var(--ink) 4%,#fff)}"
    + "body.own-shell #view-game :is(.ftc.w .r1>b,.ftc .r1 span b.up,.ftc .k span.g em){color:var(--ok)}body.own-shell #view-game :is(.ftc.l .r1>b,.ftc .r1 span b.dn,.ftc .k span.r em){color:var(--bad)}body.own-shell #view-game .ftc .k span.w em{color:var(--warn)}"
    + "body.own-shell #view-game .ftc .bt .p{border-color:var(--acc);background:var(--acc);color:#fff}"
    + "body.own-shell #main .fc-m.sys.wave.wave{color:var(--warn)!important}"
    + "body.own-shell #view-game .gm-rr.gm-rr.gm-rr.gm-rr{border-radius:0}"
    + "body.own-shell #view-game .ef-h4{margin-bottom:8px}"
    + "body.own-shell .sbh-main.sbh-main .sbfm-inf .pm i{color:#fff}"
    + "body.own-shell.v6 .sbh-fl.l>.mfl.mfl{--acc:var(--oacc);--acc-rgb:var(--oacr);--acc-t:var(--oacc)}"
    + "body.own-shell{--oacc:var(--acc);--oacr:var(--acc-rgb)}"
    + "body.own-shell #view-game :is(.fc-m.wave b,.fc-m .cc-wv,.dk-msum .warn b){color:var(--warn)!important}"
    + "body.own-shell #view-game :is(.dk-card,.dk-ltab){background:#fff}"
    + "body.own-shell #view-game :is(.dk-msum,.zt th){background:var(--oslt)}"
    + "body.own-shell #view-game .gm-race.full .gm-rr.gm-rr{border-radius:0}"
    + "body.own-shell #view-game .ef-p5.ef-in .ef-seg.seg.seg{display:flex;flex-wrap:nowrap;border-radius:99px}"
    + "body.own-shell.own-shell #main#main#main .view .ef-p5.ef-in .ef-seg.seg button.ef-seg-btn{min-width:0;min-height:0;height:26px;padding:0 9px;font-size:12px;white-space:nowrap}"
    + "body.own-shell #view-game :is(.zt .zt-pb,.zt .zt-pb u){background:#5d6068;color:#fff}"
    + "body.own-shell #view-game .zt .zt-pb i,body.own-shell #view-game .bc.u .x i{background:var(--acc);color:#fff}"
    + "body.own-shell #view-game .bc.u{background:color-mix(in srgb,var(--acc) 7%,#fff)}"
    + "body.own-shell #view-game :is(.zt b.u,.zt .cur .t,.zt-say.u,.mxg-h .us,.bc-f .u,.bc.u .x b){color:var(--acc)!important}"
    + "body.own-shell #view-game .bc .r .no{background:#8a8d94}"
    + "body.own-shell #view-game .gm-s.live em{color:var(--bad)!important}"
    + "body.own-shell #view-game .mtc-bn i{color:var(--ok)}body.own-shell #view-game .mtc-bn i.mid{color:var(--warn)!important}"
    + "body.own-shell #view-game .sbm.on{color:var(--ok)!important}body.own-shell #view-game .sbm.off{color:var(--warn)!important}"
    + "body.own-shell.v6 .sbh-main .sbh-fl :is(h4,.mfl-side .them,.mfl-plot u,.mfl-plot s,.dk-xgl span,.dk-xgl em,.msl .tg:not(.on)){color:var(--muted)!important}"
    + "body.own-shell.v6 .sbh-fl .msl.msl{background:var(--oslt)!important;color:var(--ink)}body.own-shell.v6 .sbh-fl .msl.msl :is(b,.why){color:var(--ink)}"
    + "body.own-shell.v6 .sbh-main.sbh-main .sbh-fl.r .dk-xgl{background:none!important;border:0}"
    + "body.own-shell.v6 .sbh-main.sbh-main .sbh-fl.r .msl.msl{border-block-color:color-mix(in srgb,var(--ink) 16%,transparent)!important;border-right-color:color-mix(in srgb,var(--ink) 16%,transparent)!important}"
    + "body.own-shell.v6 .sbh-main.sbh-main .sbh-fl.r .msl .tg{background:color-mix(in srgb,var(--ink) 12%,#fff)!important;color:var(--ink)!important}"
    + "body.own-shell.v6 .sbh-main.sbh-main .sbh-fl.r .msl .tg.on{background:var(--bad)!important;color:#fff!important}"
    + "body.own-shell .sbh-co :is(.co-act,.co-more,button:not(.sbh-cox)){color:var(--warn)!important}"
    + "#view-game .gm-race .gm-rr .gr-wdl .wd6>span{overflow:visible;text-overflow:clip;letter-spacing:-.03em}"
    + "html body.own-shell.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-main.sbh-main{background:none!important}"
    + "html body.own-shell.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh.sbh::after{background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.75) 50%,transparent 70%)}"
    + "html body.own-shell.own-shell #sbSlim .sbh-fl.sbh-fl.sbh-fl .cst-fk .cst-rt.cst-rt{color:#fff!important}"
    + "body.own-shell .cb-fh .x b.o{color:#5c5c63}"
    + "body.own-shell #sbSlim .sbh .sbh-tl.sbh-tl{--ink:#1d1d1f;--muted:#5c5c63;--faint:#7d7d84;--line:#c9c9cf;--soft:#e8e8ed}body.own-shell #sbSlim .sbh .sbh-tl .sbh-tlm>circle:nth-of-type(2){fill:#fff}"
    + "body.own-shell.own-shell:not([class*=ysk-sbst]) .sbh-fl.sbh-fl.sbh-fl .cst-fk :is(.big,p b){color:#1d1d1f!important}"
    + "body.own-shell.own-shell:not([class*=ysk-sbst]) .sbh-fl.sbh-fl.sbh-fl .cst-fk :is(h4,p,.big em:not(.up,.dn)){color:#5c5c63!important}"
    + "body.own-shell .cst-fk .big em.up{color:var(--ok)}body.own-shell .cst-fk .big em.dn{color:var(--bad)}"
    + "body.own-shell .cst-t4 b span.z{color:var(--muted)}body.own-shell .cst-t4 b span.u{color:var(--acc)}"
    + "html[data-theme=light] body.own-shell.own-shell .sbh.sbh .sbh-co.sbh-co .co-nx{color:#8f5600!important}"
    + "@media(max-width:1340px){html[data-uiskin=claude-white] body.own-shell header.top #gameDate:not([hidden]){display:none!important}}"
    + "body.own-shell .sbh-co :is(small,.sbh-cox){color:color-mix(in srgb,var(--ink) 64%,transparent)!important}"
    + "body.own-shell .fc-list small.pxn{color:var(--muted)!important}"
    + "#view-game .msr2-r.lb.lb{grid-template-columns:16px 30px minmax(0,1fr) auto auto}"
    + "body.v6 .sbh-fl.r .msl-rule{padding:0;color:inherit}"
    + "body.v6 .sbh-fl.r .mtc-subl:has(.msl-rule){gap:2px}"
    + "body.v6 .sbh-main .sbh-fl.r :is(.msl>b,.msl-rule,.dk-xgl b){color:#edf8f2}"
    + "body.v6 .sbh-main .sbh-fl.r :is(.msl,.dk-xgl){background:#18251f}"
    + "body.v6 .sbh-main .sbh-fl.r .msl.bad .why{color:#ff958a}"
    + "body.v6 .sbh-main .sbh-fl.r .msl .tg:not(.on){background:#2c3e35}"
    + "html[data-theme=\"light\"] body.v6 .sbh-un .sbh-fl.l>.mfl{--acc:#12714d;--acc-rgb:18,113,77;--acc-t:#0f6041}"
    + "body.v6 .sbh-un .sbh-fl.l .mfl-plot{height:178px}"
    + "body.v6 .sbh-un .sbh-fl.r .msl-rule{color:var(--muted)}"
    + "body.v6 .sbh-un .sbh-fl.r .msl-crit{font-size:12px}"
    + "html[data-theme=\"light\"] body.v6 .sbh-un .sbh-fl :is(h4,.msl-rule,.mfl-side .them,.mfl-plot u,.mfl-wait){color:#394f46!important}"
    + "html[data-theme=\"light\"] body.v6 .sbh-un .sbh-fl.l .mfl-plot .mk.goal{background:#30413b;border-radius:50%}"
    + "html[data-theme=\"light\"] body.v6 .sbh-un .sbh-fl.r .msl-crit{color:#ffd084}";
  function css() { if (document.getElementById('d8-css')) return; var s = document.createElement('style'); s.id = 'd8-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ═════ 02 선수 커리어 카드 ═════
  var CARD = { flip: {} };
  function cardRows(M) {
    // one line per season + club; the ledger shows each once (a season FM gave and 야고비 also kept stays one line, 야고비's wins)
    var by = {}, order = [];
    (M.pre || []).forEach(function (r) { var k = (r.s || r.y) + '|' + cn(r.club); if (!by[k]) { order.push(k); by[k] = { s: r.s || String(r.y), y: r.y, club: r.club, a: r.a, g: r.g, x: r.x, loan: r.loan }; } });
    (M.live || []).forEach(function (r) { var club = r.away || (M.p && M.p.club) || ''; var k = r.s + '|' + cn(r.away ? r.away : '#ours'); if (!by[k]) order.push(k); by[k] = { s: r.s, y: r.y, club: r.away || '', a: r.a, g: r.g, x: r.x, loan: r.loan, ours: !r.away }; });
    return order.map(function (k) { return by[k]; }).sort(function (a, b) { return (b.y || 0) - (a.y || 0); });
  }
  function card(d, p) {
    css();
    var C = Y.mods.career;
    if (!C || !C.model) { var id0 = 'd8cw' + (++SEQ); Y.loadMod('career', function () { var el = document.getElementById(id0); if (el) { var t = document.createElement('div'); t.innerHTML = card(S.data || d, p); el.replaceWith(t.firstChild || document.createTextNode('')); } }); return '<div id="' + id0 + '"></div>'; }
    var M = null; try { var H = window.YG_CT(); M = C.model(d, H.lgId(p.id, p.name)) || C.model(d, 'n' + cn(p.name)); } catch (e) { M = null; }
    var rows = M ? cardRows(M) : [];
    var known = rows.filter(function (r) { return nm(r.a); }), total = known.reduce(function (t, r) { return t + r.a; }, 0), goals = known.reduce(function (t, r) { return t + (r.g || 0); }, 0), ast = known.reduce(function (t, r) { return t + (r.x || 0); }, 0);
    var patch = total >= 100 ? Math.floor(total / 100) * 100 : 0, k = cn(p.name), fl = !!CARD.flip[k], club = d.club || '';
    var front = '<div class="d8c-card">' + (p.number ? '<span class="d8c-no">' + esc(p.number) + '</span>' : '') + face(p.id, p.name, 'face') + '<div><b>' + esc(p.name) + '</b><small>' + esc([fmtPos642(p.pos) || '', p.age ? p.age + '세' : '', club].filter(Boolean).join(' · ')) + '</small></div></div>';
    var back = '<div class="d8c-card d8c-back">' + lbl('통산 출전') + '<span class="d8c-big">' + (rows.length ? total : '–') + '</span><small>' + goals + '골 · ' + ast + '도움</small><small>' + esc(p.name) + '</small></div>';
    var body = rows.length ? '<div class="d8c-scroll"><table><colgroup><col style="width:25%"><col><col style="width:14%"><col style="width:11%"><col style="width:14%"></colgroup><thead><tr><th>시즌</th><th>구단</th><th>출전</th><th>골</th><th>도움</th></tr></thead><tbody>'
      + rows.map(function (r) { return '<tr class="' + (r.ours ? 'ours' : '') + '"><td>' + esc(r.s) + '</td><td title="' + esc(r.ours ? club : r.club) + '">' + esc(r.ours ? club : r.club) + (r.loan ? ' <small>(임대)</small>' : '') + '</td><td>' + (nm(r.a) ? r.a : '–') + '</td><td>' + (r.g || 0) + '</td><td>' + (r.x || 0) + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<p class="d8-note">이 선수가 경기에 나서면 시즌 장부가 채워져요.</p>';
    var seal = patch ? '<span class="d8c-seal">' + patch + '경기<small>출전 기념</small></span>' : '<small class="d8-note" style="margin:0">' + (rows.length ? '100경기까지 ' + (100 - total) + '경기' : '') + '</small>';
    return '<div class="pd-sec d8c"><div class="d8c-st">' + (fl ? back : front) + '<button type="button" class="d8-btn" data-d8flip="' + esc(k) + '">' + (fl ? '앞면 보기' : '카드 뒤집기') + '</button></div>'
      + '<div class="d8c-led">' + lbl('CAREER RECORD · 시즌 장부') + body + '<div class="d8c-ft"><span>기록 합계 <b>' + total + '경기</b>' + (M && M.thin ? ' <small class="d8-note" style="display:inline">· FM이 다른 구단 기록을 안 줘서 이 구단 기록만</small>' : '') + '</span>' + seal + '</div></div></div>';
  }
  var SEQ = 0;

  // ═════ 03 매치데이 오프닝 ═════
  var OP = { i: 0 };
  function xiSpots(d) {
    var L = (Y.xiNow(d).lineup || []).filter(function (x) { return x && x.name; }); if (L.length < 11) return null;
    var sq = {}; (d.squad || []).forEach(function (p) { sq[p.id != null ? 'i' + p.id : 'n' + cn(p.name)] = p; sq['n' + cn(p.name)] = p; });
    var Yrow = [91, 73, 57, 46, 32, 14], out = [];
    // form-all-v1: the shared layout keeps each man on his own side (a lone holder or midfielder used to stand dead centre)
    Y.xiLayout(L.slice(0, 11), function (x) { return x; }).forEach(function (row) { row.forEach(function (q) {
      var x = q.it, l = Math.max(0, Math.min(5, +x.line || 0)), p = sq[x.id != null ? 'i' + x.id : 'n' + cn(x.name)] || sq['n' + cn(x.name)] || {};
      out.push({ x: q.x, y: Yrow[l], no: p.number || '', n: ln(x.name) });
    }); });
    return out;
  }
  function opening(d, g) {
    css(); var H = !!g.home, me = d.club || '우리', xi = xiSpots(d), last = xi ? 2 : 1, i = Math.min(OP.i, last), img = '';
    var myRow = (d.table || []).filter(function (r) { return r.mine; })[0], opRow = (d.table || []).filter(function (r) { return cn(r.team) === cn(g.opp); })[0];
    var crest = d.hasCrest ? '<img src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="logo"></i>', opLogo = ''; try { opLogo = Y.clubLogo(g.logo); } catch (e) { }
    var day = String(g.date || '').slice(5, 10).replace('-', '.'), home = H ? me : g.opp, away = H ? g.opp : me;
    var team = function (mine) { var r = mine ? myRow : opRow; return '<div>' + (mine ? crest : opLogo) + '<b>' + esc(mine ? me : g.opp) + '</b><small>' + (r ? r.pos + '위 · ' + r.points + '점' : '') + '</small></div>'; };
    var scene = '';
    if (i === 0) { img = art('tunnel'); scene = '<div class="d8o-cp"><small>' + esc((g.comp || 'MATCH DAY') + ' · ' + day) + '</small><h2>킥오프를 앞두고<em>' + (H ? '홈 경기' : '원정 경기') + '</em>' + esc(home) + ' vs ' + esc(away) + '</h2></div>'; }
    else if (i === 1) { img = art('tunnel'); scene = '<div class="d8o-vs">' + (H ? team(true) : team(false)) + '<i>VS</i>' + (H ? team(false) : team(true)) + '</div>'; }
    else { img = art('tunnel'); scene = '<div class="d8o-cp"><small>FM 지금 선발 · ' + esc(Y.formNow(d)) + '</small><h2>' + esc(me) + '<em>킥오프 전에 바뀔 수 있어요</em></h2></div><div class="d8o-xi">' + xi.map(function (s) { return '<span class="d8o-m" style="left:' + s.x + '%;top:' + s.y + '%"><b>' + esc(s.no || '·') + '</b><small>' + esc(s.n) + '</small></span>'; }).join('') + '</div>'; }
    var steps = [['0', '터널'], ['1', '대진']].concat(xi ? [['2', '선발']] : []);
    return '<div class="d8o" role="region" aria-label="매치데이 오프닝"><div class="d8o-scr"' + (img ? ' style="background-image:url(' + img + ')"' : '') + '>' + scene + '</div>'
      + '<div class="d8o-ft"><div class="d8-row">' + steps.map(function (s) { return '<button type="button" class="d8-btn' + (String(i) === s[0] ? ' on' : '') + '" data-d8op="' + s[0] + '">' + s[1] + '</button>'; }).join('') + (xi ? '' : '<small class="d8-note" style="margin:0">선발 명단을 아직 못 읽어서 대진까지만 보여 줘요</small>') + '</div>'
      + '<div class="d8-row">' + (i < last ? '<button type="button" class="d8-btn main" data-d8op="' + (i + 1) + '">다음 장면</button>' : '') + '<button type="button" class="d8-btn" data-d8op="x">' + (i < last ? '건너뛰기' : '프로그램으로') + '</button></div></div></div>';
  }
  function openingMount(d, g, box) {
    if (!box) return; OP.i = 0;
    var draw = function () { var old = box.querySelector('.d8o'); var t = document.createElement('div'); t.innerHTML = opening(S.data || d, g); if (old) old.replaceWith(t.firstChild); else { box.style.position = box.style.position || 'relative'; box.appendChild(t.firstChild); } };
    draw(); if (!Y.d8art) needArt(function () { if (box.querySelector('.d8o')) draw(); });
    if (box._d8h) box.removeEventListener('click', box._d8h);   // one listener per programme, even when 🎬 is pressed again
    var f0 = box.querySelector('.d8o [data-d8op="1"]'); if (f0) try { f0.focus(); } catch (e) { }
    box.addEventListener('click', box._d8h = function h(e) { var b = e.target.closest && e.target.closest('[data-d8op]'); if (!b) return; e.stopPropagation(); var v = b.getAttribute('data-d8op'); if (v === 'x') { var o = box.querySelector('.d8o'); if (o) o.remove(); box.removeEventListener('click', h); box._d8h = null; var ob = box.querySelector('[data-mpopen]'); if (ob) try { ob.focus(); } catch (er) { } return; } OP.i = +v || 0; draw(); var nb = box.querySelector('[data-d8op="' + v + '"]'); if (nb) nb.focus({ preventScroll: true }); });
  }

  // ═════ 04 유소년 성장 수첩 ═════
  function yk(p) { return p.id != null ? 'id:' + p.id : 'name:' + p.name; }
  function attrK(k) { try { return window.YG_YG().attrKo(k); } catch (e) { return k; } }
  function youth(d) {
    css(); var y = d.youth || {}, ps = (y.players || []).filter(function (p) { return p && p.name && !p.borrowed; }); if (!ps.length) return '';
    var sel = ps.filter(function (p) { return yk(p) === S.ydevSel; })[0] || ps[0];
    var list = function (a) { return (a || []).slice(0, 3).map(function (x) { return x && x.name ? attrK(x.name) + (nm(x.value) ? ' ' + x.value : '') : esc(x); }).join(' · ') || '–'; };
    return '<div class="card d8y-card"><h3>📒 성장 수첩<small>육성 보드에서 고른 선수 · FM 에는 아무것도 안 보내요</small></h3><div class="d8y"><div class="d8y-pg"><div class="d8y-hd">' + face(sel.id, sel.name, 'face') + '<div><h3>' + esc(sel.name) + '</h3><small>' + esc([sel.age>0?sel.age+'세':'',fmtPos642(sel.pos)].filter(Boolean).join(' · ')) + '</small></div></div>'
      + '<table class="d8y-t" data-nosort><tr><th scope="row">강점</th><td>' + esc(list(sel.strengths)) + '</td></tr><tr><th scope="row">보완</th><td>' + esc(list(sel.weaknesses)) + '</td></tr><tr><th scope="row">키울 능력</th><td>' + esc((sel.focus || []).map(attrK).join(' · ') || '–') + '</td></tr></table></div>'
      + '<div class="d8y-pg">' + lbl('DEVELOPMENT · 자리와 계획') + '<div class="d8y-cl"><small>같은 자리 1군</small><b>' + esc(sel.blocker || '–') + '</b></div>'
      + '<p class="d8-note">출전 단계 계획(유스 → 임대 → 1군 로테이션 → 주전)은 바로 아래 육성 보드에서 카드를 옮겨 정해요. 이 수첩은 고른 선수의 강점 · 보완 · 키울 능력만 모아 보여줘요.</p></div></div></div>';
  }

  // ═════ 05 시즌 연감 책장 ═════
  function shelf(d, at) {
    css(); var B = Y.mods.book, cs = (d.careerSeasons || []).filter(function (x) { return x && x.season; }); if (!B || !B.pages || !cs.length) return '';
    var P = []; try { P = B.pages(d) || []; } catch (e) { P = []; } if (!P.length) return '';
    if (d.season && !cs.some(function (x) { return x.season === d.season && (!x.club || x.club === d.club); })) cs = cs.concat([{ season: d.season, club: d.club, outcome: '진행 중' }]);   // the season being played has its 장 too
    var spines = cs.map(function (x) {
      var i = -1; for (var j = 0; j < P.length; j++) if (!/bk-cover|bk-toc/.test(P[j]) && P[j].indexOf(esc(x.season)) >= 0 && (!x.club || P[j].indexOf(esc(x.club)) >= 0)) { i = j; break; }
      var up = /승격/.test(x.outcome || ''), tro = String(x.trophies || '').trim(), t = tro ? 1 : up ? 0 : 2;
      return i < 0 ? '' : '<button type="button" class="t' + t + (i === at || i === at + 1 ? ' on' : '') + '" data-bkgo="' + (i - (window.innerWidth < 900 ? 0 : i % 2)) + '" title="' + esc(x.season + ' · ' + (x.club || '') + ' · ' + [x.division, x.position, x.outcome].filter(Boolean).join(' ') + (tro ? ' · 🏆 ' + tro : '')) + '">' + esc(String(x.season).replace(/^20/, '')) + (tro ? '<i>🏆</i>' : up ? '<i>▲</i>' : '') + '</button>';
    }).join('');
    return spines ? '<div class="d8s" role="group" aria-label="시즌 책장">' + spines + '</div><p class="d8s-key">책등 = 시즌 · 🏆 그 시즌 우승 트로피 · ▲ 승격 · 누르면 그 시즌 장으로</p>' : '';
  }

  // ═════ 06 교체 타이밍 보드 (경기 중, 접힘) ═════
  var SB = { open: false, out: null, inn: null };
  function sbCond(v) {
    if (typeof v !== 'number' && (typeof v !== 'string' || !v.trim())) return null;
    return nm(+v) && +v >= 0 && +v <= 100 ? +v : null;
  }
  function sbCtx(d, m, mineHome) {
    var sq = {}; (d.squad || []).forEach(function (p) { sq[cn(p.name)] = p; });
    var men = (mineHome ? m.hMen : m.aMen) || [], played = {}; men.forEach(function (p) { if (p && p.name) played[cn(p.name)] = 1; });
    var on = men.filter(function (p) { return p && p.name && !p.gone && p._mtOff !== true && !(p.off != null && !isNaN(p.off)) && !p.red; }).slice(0, 11).map(function (p) { var q = sq[cn(p.name)] || {}; return { n: cn(p.name), pos: q.pos || p.pos || '', cond: sbCond(p.cond), y: !!p.yellow, r: p.rating != null ? +p.rating : null }; });
    var bench = ((mineHome ? m.hBench : m.aBench) || []).filter(function (p) { return p && p.name && !played[cn(p.name)]; }).map(function (p) { var q = sq[cn(p.name)] || {}; return { n: cn(p.name), pos: q.pos || p.pos || '', cond: sbCond(p.cond) != null ? +p.cond : sbCond(q.cond) }; });   // bench-cond-v1: FM's bench rows carry no condition on the PC → the squad's (same as the 후보 list)
    return { on: on, bench: bench };
  }
  function grp(pos) { pos = String(pos || '').toUpperCase(); return /GK/.test(pos) ? 'G' : /^(DM|CDM|M|CM|LM|RM)/.test(pos) ? 'M' : /^(D|RB|LB|CB|WB|LWB|RWB)/.test(pos) ? 'D' : 'A'; }
  function cc(v) { return v == null ? '' : v <= 72 ? 'lo' : v < 80 ? 'mid' : ''; }
  function pc(v) { return v == null ? '–' : Math.round(v) + '%'; }
  function fitPitch(h, marker, fm) {   // fm: FM's own lanes, kept as they are
      // One lane per chip, preserving left/right order. Split malformed bands of >5 only.
      var lanes = {}, dots = [], rows = [], k = 0, xy = /left:([\d.]+)%;top:(\d+)px/g;
      h.replace(xy, function (_, x, y) { var p = { x: +x }; dots.push(p); (lanes[y] = lanes[y] || []).push(p); });
      Object.keys(lanes).forEach(function (y) {
        var r = lanes[y].sort(function (a, b) { return a.x - b.x; });
        while (r.length) rows.push(r.splice(0, 5));
      });
      rows.forEach(function (r, i) {
        var gap = 100; r.forEach(function (p, j) { if (j) gap = Math.min(gap, p.x - r[j - 1].x); });
        r.forEach(function (p, j) {
          var n = r.length, x = fm ? Math.max(11, Math.min(89, p.x)) : n === 1 ? Math.max(20, Math.min(80, p.x)) : n === 2 ? (j ? Math.min(81, Math.max(69, p.x)) : Math.max(19, Math.min(31, p.x))) : (j + .5) * 100 / n;
          p.css = 'left:' + x.toFixed(2) + '%;top:' + (rows.length < 2 ? 50 : 14 + 72 * i / (rows.length - 1)).toFixed(2) + '%;--lane:' + Math.min(38, fm ? gap : 100 / n).toFixed(2) + '%';
        });
      });
      return h.replace(/★<\/i>/g, '</i>').replace(marker, 'class="mx-pitch shp-p" style="--pitch-h:' + Math.max(260, 74 * (rows.length - 1)) + 'px"').replace(xy, function () { return dots[k++].css; });
  }
  // Same live snapshot as the desk. No estimates for missing stats or a team without shots.
  function compare(m, mh, ours) {
    function side(home, men) {
      var st = (home ? m.hStats : m.aStats) || {};
      var shots = +st.TotalShots, xg = st.ExpectedGoals;
      var rate = isFinite(shots) && shots > 0 && xg != null && xg !== '' && isFinite(+xg) && +xg >= 0 ? (+xg / shots).toFixed(3) : '';
      var cards = (men || []).filter(function (p) {
        return p && p.yellow && !p.red && p.name && !p.gone && !p._mtOff && !(p.off != null && !isNaN(p.off));
      }).map(function (p) { return '<span title="' + esc(cn(p.name)) + '">' + esc(/[가-힣]/.test(p.name) ? cn(p.name) : ln(cn(p.name))) + '</span>'; }).join('');
      return { rate: rate && rate + '<small>' + (+xg).toFixed(2) + ' ÷ ' + shots + '회</small>', cards: cards };
    }
    var us = side(mh, ours), opp = side(!mh, mh ? m.aMen : m.hMen);
    var rate = us.rate || opp.rate, risk = us.cards || opp.cards;
    if (!rate && !risk) return '';
    return '<div class="dk-brief98"><b>양 팀 비교</b><strong>우리</strong><strong>상대</strong>'
      + (rate ? '<span title="누적 기대 득점 ÷ 전체 슈팅 수">슈팅당 xG</span><b>' + (us.rate || '–') + '</b><b>' + (opp.rate || '–') + '</b>' : '')
      + (risk ? '<span title="현재 뛰는 선수 중 경고를 받은 선수">경고 선수</span><div>' + (us.cards || '–') + '</div><div>' + (opp.cards || '–') + '</div>' : '') + '</div>';
  }

  function subsSlot(d, m, mineHome) {
    if (!m || !m.live || m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || ''))) return '';   // no subs after the whistle
    var C = sbCtx(d, m, mineHome); if (!C.on.length) return '';
    var tired = 0, known = 0, booked = 0;
    C.on.forEach(function (p) {
      if (p.cond != null) { known++; if (p.cond <= 72) tired++; }
      if (p.y) booked++;
    });
    // Count only observed conditions. The feed does not guarantee a full XI.
    var fatigue = !known ? '체력 모름' : known < C.on.length || C.on.length < 11
      ? '체력 확인 ' + known + '명 · 72% 이하 ' + tired + '명'
      : '체력 72% 이하 ' + tired + '명';
    var left = function (v) { return v != null && /^\d+$/.test(String(v)); };
    var info = [left(m.qsSubs) ? '남은 교체 ' + (+m.qsSubs) + '명' : '', left(m.qsStops) ? '기회 ' + (+m.qsStops) + '회' : ''].filter(Boolean).join(' · ');
    var head = '<summary title="' + fatigue + ' · 경고 ' + booked + '명">교체 타이밍 보드 <small>'
      + (info || fatigue) + '</small><b>' + (SB.open ? '접기 ▴' : '비교 ▾') + '</b></summary>';
    if (!SB.open) return '<details class="d8b" data-d8sb="1">' + head + '</details>';
    css();
    var fx = (m.home || '') + '|' + (m.away || '') + '|' + (m.date || ''), st = store(d);
    var on = C.on.slice().sort(function (a, b) { return (a.cond == null ? 999 : a.cond) - (b.cond == null ? 999 : b.cond) || (b.y ? 1 : 0) - (a.y ? 1 : 0); });
    var out = on.filter(function (p) { return p.n === SB.out; })[0] || on[0];
    var bench = C.bench.slice().sort(function (a, b) { return (grp(b.pos) === grp(out.pos) ? 1 : 0) - (grp(a.pos) === grp(out.pos) ? 1 : 0) || (b.cond || 0) - (a.cond || 0); });
    var inn = bench.filter(function (p) { return p.n === SB.inn; })[0] || bench[0];
    var saved = st.sub[fx] && st.sub[fx][out.n], sp = saved ? bench.filter(function (b) { return b.n === saved; })[0] : null;
    var man = function (p, k, on0) { return '<button type="button" class="d8b-p' + (on0 ? ' on' : '') + '" data-d8sb' + k + '="' + esc(p.n) + '">' + (p.y ? '<i class="d8b-y" title="경고"></i>' : '') + '<span>' + esc(ln(p.n)) + ' <small>' + esc(fmtPos642(p.pos)) + '</small></span><em class="' + cc(p.cond) + '">' + pc(p.cond) + '</em></button>'; };
    var pitchL = '<div class="d8b-bx">' + lbl('피치 위 · 컨디션 낮은 순') + on.map(function (p) { return man(p, 'o', p === out); }).join('') + '</div>';
    return '<details class="d8b" data-d8sb="1" open>' + head + '<div class="d8b-g">'
      + '<div class="d8b-bx d8b-pv">' + lbl('교체안 미리보기') + '<div class="d8b-arw">' + esc(ln(out.n)) + ' → ' + esc(inn ? ln(inn.n) : '벤치 없음') + '</div><div class="d8b-big">' + pc(out.cond) + ' → ' + pc(inn && inn.cond) + '</div>'
      + '<p class="d8-note">' + esc(fmtPos642(out.pos)) + (out.y ? ' · 경고 1장' : '') + (out.r != null ? ' · 평점 ' + out.r.toFixed(1) : '') + '</p>'
      + (inn ? '<button type="button" class="d8-btn main" data-d8sbq="' + esc(inn.n) + '" data-fx="' + esc(fx) + '" data-out="' + esc(out.n) + '">교체안 담기</button>' : '')
      + (saved ? '<p class="d8b-q" role="status">' + (sp ? '담긴 교체안' : '이전 메모 · 벤치 재확인') + ' · ' + esc(ln(out.n)) + ' → ' + esc(ln(saved)) + '</p>' : '')
      + '<p class="d8-note">교체안은 이 기기 메모예요. 실제 교체는 FM 에서 해요' + (Y.labOn && Y.labOn() ? ' (Quick Sub+ 실험 기능이 켜져 있으면 거기서도)' : '') + '.</p></div>'
      + pitchL
      + '<div class="d8b-bx">' + lbl('벤치 · 같은 줄 먼저') + (bench.length ? bench.map(function (p) { return man(p, 'i', p === inn); }).join('') : '<p class="d8-note">남은 벤치 선수가 없어요</p>') + '</div></div></details>';
  }

  // ═════ 07 임대생 관찰실 ═════
  function loan(d, k) {
    css(); var p = ((d.youth || {}).players || []).filter(function (x) { return x && x.onLoan && yk(x) === k; })[0]; if (!p) return '';
    var log = (p.track || {}).loans || [], cells = [], prev = null, club = '';
    log.forEach(function (l) {
      if (!l || (p.loanClub && l.Club !== p.loanClub)) { prev = null; return; }
      var a = (typeof l.Apps === 'number' || typeof l.Apps === 'string') && /^\d+$/.test(l.Apps) ? +l.Apps : null;
      var ok = a != null && prev != null && a >= prev && l.Club && l.Club === club;
      cells.push({ d: l.D, v: ok ? a - prev : null }); prev = a; club = l.Club;
    });
    cells = cells.slice(-4); while (cells.length < 4) cells.unshift(null);
    var max = Math.max.apply(null, cells.map(function (c) { return c && c.v != null ? c.v : 0; }).concat([3]));
    var bars = cells.map(function (c, i) { var v = c ? c.v : null; return '<div class="d8l-c"><b class="' + (v == null ? 'unk' : '') + '">' + (v == null ? '아직 없음' : v + '경기') + '</b><div class="d8l-tr"><i style="height:' + (v == null ? 0 : Math.max(v ? 6 : 0, Math.round(v / max * 100))) + '%"></i></div><small>' + (c && c.d ? esc(String(c.d).slice(5, 10).replace('-', '.')) : (i + 1) + '번째') + '</small></div>'; }).join('');
    var st = store(d), note = st.ln[k] || {};
    var ph = '';   // Fable 12-09: no photo here (it pulled the art file into the loan tab)
    return '<div class="card d8l-card">' + (ph ? '<div class="d8l-ph" style="background-image:url(' + ph + ')" aria-hidden="true"></div>' : '') + '<h3>🔭 임대생 관찰실<small>점검 사이에 늘어난 출전 경기</small></h3><p class="d8-note" style="margin:0 0 8px">FM 은 임대 선수의 경기별 출전 시간을 주지 않아서 경기 수로 봐요 · 첫 점검과 모르는 칸은 비워 둬요</p><div class="d8l"><div>' + lbl((p.loanClub || '임대 구단') + ' · 최근 점검 4번') + '<div class="d8l-bars">' + bars + '</div></div>'
      + '<div>' + lbl('점검 메모') + '<textarea maxlength="500" data-d8lnote="' + esc(k) + '" placeholder="다음 점검 때 확인할 내용">' + esc(note.t || '') + '</textarea><div class="d8-row" style="margin-top:6px"><button type="button" class="d8-btn main" data-d8lsave="' + esc(k) + '">메모 저장</button>' + (note.at ? '<small class="d8-note" style="margin:0">' + esc(String(note.at).slice(0, 10)) + ' 저장</small>' : '') + '</div></div></div></div>';
  }

  // ═════ 08 승격 경우의 수 (만약에 계산기 아래) ═════
  function race(d, pick, fx, gid) {
    css(); var T = (d.table || []).filter(function (r) { return r && r.team && nm(+r.points); }); if (T.length < 4) return '';
    var me = T.filter(function (r) { return r.mine; })[0]; if (!me) return '';
    var hasUp = T.some(function (r) { return r.zone === 'up'; }), A = T.filter(function (r) { return r.zone === 'champion' || r.zone === 'up'; }).length; if (!A) return '';
    var st = d.status || {}, total = st.remaining != null && isFinite(+st.remaining) && (+st.remaining > 0 || me.played >= 10) ? me.played + (+st.remaining) : (T.length - 1) * 2;   // the same season length as 시즌 전망 (simulate)
    var myRem = Math.max(0, total - (me.played || 0)); if (myRem > 6) return '';
    var picked = 0, got = 0; (fx || []).forEach(function (g) { var r = pick && pick[gid(g)]; if (r) { picked++; got += r === 'W' ? 3 : r === 'D' ? 1 : 0; } });
    var unp = Math.max(0, myRem - picked), myMin = +me.points + got, myMax = myMin + 3 * unp, goal = hasUp ? '자동 승격' : '우승';
    var oth = T.filter(function (r) { return r !== me; }).map(function (r) { var rem = Math.max(0, total - (+r.played || 0)); return { r: r, pts: +r.points, rem: rem, max: +r.points + 3 * rem }; });
    var cnt = function (f) { return oth.filter(f).length; };
    var verdict, cls;
    var aboveMax = cnt(function (o) { return o.max > myMin; }), tieMax = cnt(function (o) { return o.max === myMin; });
    var aboveNow = cnt(function (o) { return o.pts > myMax; }), tieNow = cnt(function (o) { return o.pts === myMax; });
    if (aboveMax + tieMax < A) { verdict = [goal + ' 확정', '다른 팀이 남은 경기를 다 이겨도 ' + A + '위 안이에요.']; cls = 'ok'; }
    else if (aboveMax < A) { verdict = ['판정 보류 · 승점 동률 가능', '최악이면 ' + tieMax + '팀과 승점이 같아져요. 득실 · 맞대결 같은 순위 기준은 야고비가 모두 알 수 없어서 확정이라고 하지 않아요.']; cls = 'hold'; }
    else if (aboveNow >= A) { verdict = [goal + ' 불가', (picked ? '고른 결과대로면 ' + (unp ? '나머지를 다 이겨도 ' : '') : '남은 경기를 다 이겨도 ') + '이미 ' + aboveNow + '팀이 위에 있어요.']; cls = 'no'; }
    else if (aboveNow + tieNow >= A) { verdict = ['판정 보류 · 동률이면 순위 기준으로', '다 이기면 승점이 같은 팀이 생겨요. 득실 · 맞대결 기준은 FM 규정으로 갈려요.']; cls = 'hold'; }
    else {
      // only totals that unp games can give (3 per win, 1 per draw): 2 games never make 5 points (Fable 12-09)
      var reach = {}; for (var w = 0; w <= unp; w++) for (var dr = 0; dr + w <= unp; dr++) reach[3 * w + dr] = [w, dr];
      var need = null, needWD = null; Object.keys(reach).map(Number).sort(function (a, b) { return a - b; }).some(function (k) { if (k < 1) return false; var m2 = myMin + k; if (cnt(function (o) { return o.max >= m2; }) < A) { need = k; needWD = reach[k]; return true; } return false; });
      verdict = ['아직 열려 있어요', need != null ? '남은 ' + unp + '경기에서 ' + (needWD[0] ? needWD[0] + '승' : '') + (needWD[1] ? (needWD[0] ? ' ' : '') + needWD[1] + '무' : '') + '(승점 ' + need + ') 이상이면 다른 결과와 상관없이 ' + goal + ' 확정이에요.' : (unp ? (picked ? '고른 결과에 나머지 ' + unp + '경기를 다 이겨도' : '우리가 남은 ' + unp + '경기를 다 이겨도') : '고른 결과대로면') + '(' + myMax + '점) 확정은 아니에요. ' + (function () { var th = oth.filter(function (o) { return o.max >= myMax; }).sort(function (x, y) { return y.max - x.max; }), nd = Math.max(1, th.length - (A - 1)); return th.length === 1 ? th[0].r.team + '(최대 ' + th[0].max + ')가 ' + myMax + '점 아래로 끝나야 해요.' : th.slice(0, 4).map(function (o) { return o.r.team + '(최대 ' + o.max + ')'; }).join(' · ') + ' 중 ' + nd + '팀이 ' + myMax + '점 아래로 끝나야 해요.'; })()]; cls = '';
    }
    var rows = oth.concat([{ r: me, pts: myMin, rem: unp, max: myMax, me: 1 }]).sort(function (a, b) { return b.pts - a.pts || b.max - a.max; });
    var show = rows.filter(function (o, i) { return i < A + 4 && (o.me || o.max >= myMin - 0 || i < A + 1); }).slice(0, 9);
    var tb = '<table><thead><tr><th>지금</th><th>팀</th><th>승점</th><th>남은 경기</th><th>최대 승점</th></tr></thead><tbody>' + show.map(function (o, i) { return '<tr class="' + (o.me ? 'me' : '') + (i === A - 1 ? ' cut' : '') + '"><td>' + (o.r.pos || i + 1) + '</td><td>' + esc(o.r.team) + (o.me && picked ? ' <small>(고른 ' + picked + '경기 반영)</small>' : '') + '</td><td>' + o.pts + '</td><td>' + o.rem + '</td><td>' + o.max + '</td></tr>'; }).join('') + '</tbody></table>';
    return '<div class="d8r"><div class="d8r-hd"><h4>🏁 ' + goal + ' 경우의 수</h4><small>' + goal + ' ' + A + '자리 · 남은 리그 ' + myRem + '경기 · 승점만으로 따져요 (승 3 · 무 1 · 패 0) · 위에서 고른 결과가 반영돼요</small></div>'
      + '<div class="d8r-v ' + cls + '" role="status"><b>' + esc(verdict[0]) + '</b>' + esc(verdict[1]) + '</div>' + tb + '<p class="d8-note">굵은 선 = ' + goal + ' 마지막 자리 · 다른 팀끼리의 남은 대진은 몰라서 각 팀 최대 승점으로 계산해요.</p></div>';
  }

  // ═════ 11 원정 티켓 여권 (기록실 › 팀 기록 아래) ═════
  var PP = { sea: '', opp: '', sel: '' };
  function awayLog(d) {
    var IN = window.YG_IN ? window.YG_IN() : null; if (!IN) return [];
    var L = []; try { L = IN.loadJson(IN.matchLogKey(d), []) || []; } catch (e) { L = []; }
    var seen = {};
    return L.filter(function (m) { if (!m || !m.date || !m.opp || m.home || (m.club && m.club !== d.club) || (IN.isFriendlyComp && IN.isFriendlyComp(m.comp))) return false; var k = String(m.date).slice(0, 10) + '|' + m.opp; if (seen[k]) return false; seen[k] = 1; return true; })
      .map(function (m) { return { id: String(m.date).slice(0, 10) + '|' + m.opp, date: String(m.date).slice(0, 10), opp: m.opp, gf: m.gf, ga: m.ga, res: m.res, comp: m.comp || '', season: m.season || '', pen: m.pen }; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
  }
  function dt(s) { return String(s || '').replace(/-/g, '.'); }
  var RK = { W: '승', D: '무', L: '패' };
  function passport(d) {
    css(); var all = awayLog(d); if (!all.length) return '';
    var seas = []; all.forEach(function (m) { if (m.season && seas.indexOf(m.season) < 0) seas.push(m.season); });
    if (PP.sea && seas.indexOf(PP.sea) < 0) PP.sea = '';
    var inSea = all.filter(function (m) { return !PP.sea || m.season === PP.sea; });
    var opps = []; inSea.forEach(function (m) { if (opps.indexOf(m.opp) < 0) opps.push(m.opp); }); opps.sort(function (a, b) { return a.localeCompare(b, 'ko'); });
    if (PP.opp && opps.indexOf(PP.opp) < 0) PP.opp = '';
    var list = inSea.filter(function (m) { return !PP.opp || m.opp === PP.opp; }), sel = list.filter(function (m) { return m.id === PP.sel; })[0] || list[0];
    var vs = sel ? all.filter(function (m) { return m.opp === sel.opp; }).slice().sort(function (a, b) { return a.date.localeCompare(b.date); }) : [];   // stamps use every away game we hold, not only the filtered ones
    var first = vs[0], win = vs.filter(function (m) { return m.res === 'W'; })[0], last = vs[vs.length - 1], w = vs.filter(function (m) { return m.res === 'W'; }).length, dr = vs.filter(function (m) { return m.res === 'D'; }).length;
    var places = {}; all.forEach(function (m) { places[m.opp] = 1; });
    var opt = function (v, t, on) { return '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    var stamp = function (lab, m, cls) { return '<div class="d8p-st ' + (cls || '') + (m ? '' : ' none') + '"><small>' + lab + '</small><b>' + (m ? esc(dt(m.date)) : '아직') + '</b>' + (m ? '<em>' + esc(m.gf + '-' + m.ga) + ' ' + (RK[m.res] || '') + '</em>' : '') + '</div>'; };
    var tk = sel ? '<div class="d8p-tk"><div class="d8p-tm">' + lbl('AWAY TICKET · ' + (sel.comp || '')) + '<h3>' + esc(sel.opp) + ' 원정</h3><p>' + esc(dt(sel.date)) + (sel.season ? ' · ' + esc(sel.season) : '') + '</p></div><div class="d8p-ts"><b class="r' + esc(sel.res) + '">' + esc(sel.gf + ' - ' + sel.ga) + '</b><small>' + (RK[sel.res] || '') + (sel.pen ? ' · 승부차기 ' + (sel.pen === 'W' ? '승' : '패') : '') + '</small></div></div>'
      + '<div class="d8p-sts">' + stamp('기록상 첫 방문', first) + stamp('첫 원정 승', win, 'win') + stamp('최근 원정', last) + '<div class="d8p-st"><small>' + esc(sel.opp) + ' 원정 전적</small><b>' + w + '승 ' + dr + '무 ' + (vs.length - w - dr) + '패</b><em>' + vs.length + '번 방문</em></div></div>' : '';
    return '<div class="card d8p"><h3>🎫 원정 티켓 여권<small>야고비가 기록한 원정 경기 ' + all.length + '번 · 다녀온 구단 ' + Object.keys(places).length + '곳 · 첫 방문 · 첫 승은 야고비 기록상</small></h3>'
      + '<div class="d8-row"><label class="d8p-f">시즌 <select data-d8pp="sea">' + opt('', '전체 시즌', !PP.sea) + seas.map(function (s0) { return opt(s0, s0, PP.sea === s0); }).join('') + '</select></label><label class="d8p-f">상대 <select data-d8pp="opp">' + opt('', '전체 상대', !PP.opp) + opps.map(function (o) { return opt(o, o, PP.opp === o); }).join('') + '</select></label><small class="d8-note" style="margin:0">' + (list.length > 60 ? '최근 60장 표시 · 모두 ' : '') + list.length + '장</small></div>'
      + '<div class="d8p-g"><div class="d8p-ls" role="listbox" aria-label="원정 티켓">' + list.slice(0, 60).map(function (m) { return '<button type="button" role="option" aria-selected="' + (m === sel) + '" class="d8p-li' + (m === sel ? ' on' : '') + '" data-d8ppsel="' + esc(m.id) + '"><span>' + esc(dt(m.date).slice(2)) + '</span><b>' + esc(m.opp) + '</b><em class="r' + esc(m.res) + '">' + esc(m.gf + '-' + m.ga) + '</em></button>'; }).join('') + '</div><div>' + tk + '</div></div></div>';
  }

  // ═════ 12 시즌별 유니폼 보관실 (명예의 전당 › 👕) ═════
  var KITS = [['home', '홈'], ['away', '원정'], ['third', '서드']], KS = { sea: '' };
  function kitKey(d) { return Y.careerKey(d, 'kits'); }
  function kitStore(d) { var s = Y.loadJson(kitKey(d), null); return s && typeof s === 'object' ? s : {}; }
  function kits(d) {
    css(); var IN = window.YG_IN ? window.YG_IN() : null, st = kitStore(d);
    var seas = (d.careerSeasons || []).filter(function (x) { return x && x.season && (!x.club || x.club === d.club); }).map(function (x) { return x.season; });
    if (d.season && seas.indexOf(d.season) < 0) seas.push(d.season); seas = seas.slice().reverse();
    var sea = KS.sea && seas.indexOf(KS.sea) >= 0 ? KS.sea : seas[0]; KS.sea = sea; var S0 = st[sea] || {};
    var L = []; try { L = (IN.loadJson(IN.matchLogKey(d), []) || []).filter(function (m) { return m && m.date && (!m.club || m.club === d.club) && (m.season === sea) && !(IN.isFriendlyComp && IN.isFriendlyComp(m.comp)); }); } catch (e) { L = []; }
    L = L.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var used = {}; KITS.forEach(function (k) { var f = S0[k[0]] && S0[k[0]].fx; if (f) used[f] = k[0]; });
    var mid = function (m) { return String(m.date).slice(0, 10) + '|' + m.opp; };
    var cell = function (k) {
      var K = S0[k[0]] || {}, fx = K.fx ? L.filter(function (m) { return mid(m) === K.fx; })[0] : null;
      return '<div class="d8k-c"><div class="d8k-img">' + (K.img ? '<img src="' + esc(K.img) + '" alt="' + esc(sea + ' ' + k[1] + ' 유니폼') + '">' : '<span>👕</span>') + '</div><b>' + k[1] + '</b>'
        + '<label class="d8-btn d8k-up">' + (K.img ? '그림 바꾸기' : '그림 올리기') + '<input type="file" accept="image/png,image/webp,image/jpeg" data-d8kimg="' + k[0] + '" hidden></label>' + (K.img ? '<button type="button" class="d8-btn" data-d8kdel="' + k[0] + '">그림 지우기</button>' : '')
        + '<label class="d8p-f">대표 경기 <select data-d8kfx="' + k[0] + '"><option value="">미지정</option>' + L.map(function (m) { var id = mid(m), other = used[id] && used[id] !== k[0]; return '<option value="' + esc(id) + '"' + (K.fx === id ? ' selected' : '') + (other ? ' disabled' : '') + '>' + esc(dt(m.date).slice(2) + ' ' + (m.home ? 'vs ' : '@ ') + m.opp + ' ' + m.gf + '-' + m.ga) + (other ? ' (다른 킷)' : '') + '</option>'; }).join('') + '</select></label>'
        + (fx ? '<p class="d8k-fx">⭐ ' + esc(dt(fx.date)) + ' ' + (fx.home ? 'vs ' : '@ ') + esc(fx.opp) + ' <b>' + esc(fx.gf + '-' + fx.ga) + '</b></p>' : '<p class="d8k-fx none">기억하고 싶은 경기를 골라 둬요</p>') + '</div>';
    };
    return '<div class="card d8k"><h3>👕 유니폼 보관실<small>시즌마다 홈 · 원정 · 서드와 그 유니폼의 대표 경기</small></h3><p class="d8-note" style="margin:0 0 8px">그림은 직접 올려요 (FM 은 유니폼 그림을 야고비에 주지 않아요) · 이 기기에만 저장</p>'
      + '<div class="d8-row" role="group" aria-label="시즌">' + seas.map(function (s0) { return '<button type="button" class="d8-btn' + (s0 === sea ? ' on' : '') + '" data-d8ksea="' + esc(s0) + '">' + esc(s0) + '</button>'; }).join('') + '</div>'
      + '<div class="d8k-g">' + KITS.map(cell).join('') + '</div><p class="d8-note">한 경기는 한 유니폼의 대표 경기만 될 수 있어요. 바꾸려면 원래 유니폼을 미지정으로 돌린 뒤 골라요.</p></div>';
  }
  function kitImg(file, done) {
    var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var h = Math.min(320, im.height), w = Math.round(im.width * h / im.height), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); var u = ''; try { u = c.toDataURL('image/webp', 0.85); if (!/^data:image\/webp/.test(u)) u = c.toDataURL('image/png'); } catch (e) { u = ''; } done(u); }; im.onerror = function () { done(''); }; im.src = r.result; }; r.onerror = function () { done(''); }; r.readAsDataURL(file);
  }
  function redrawCard(sel, html) { var c = document.querySelector(sel); if (!c) return; var w = document.createElement('div'); w.innerHTML = html; if (w.firstChild) c.replaceWith(w.firstChild); }
  document.addEventListener('change', function (e) {
    var t = e.target, d = S.data; if (!t || !d || !t.getAttribute) return;
    var pp = t.getAttribute('data-d8pp'); if (pp) { PP[pp] = t.value; PP.sel = ''; redrawCard('.d8p', passport(d)); var f = document.querySelector('[data-d8pp="' + pp + '"]'); if (f) f.focus(); return; }
    var kf = t.getAttribute('data-d8kfx'); if (kf) { var st = kitStore(d), S0 = st[KS.sea] = st[KS.sea] || {}; S0[kf] = S0[kf] || {}; if (t.value && KITS.some(function (k) { return k[0] !== kf && S0[k[0]] && S0[k[0]].fx === t.value; })) { t.value = S0[kf].fx || ''; return; } S0[kf].fx = t.value || ''; Y.saveJson(kitKey(d), st); redrawCard('.d8k', kits(d)); return; }
    var ki = t.getAttribute('data-d8kimg'); if (ki && t.files && t.files[0]) { kitImg(t.files[0], function (u) { if (!u) { try { Y.toast('👕', '그림을 읽지 못했어요', 'PNG · WEBP · JPG 파일을 골라 주세요', false); } catch (er) { } return; } var st = kitStore(d), S0 = st[KS.sea] = st[KS.sea] || {}; S0[ki] = S0[ki] || {}; S0[ki].img = u; var ok = true; try { Y.saveJson(kitKey(d), st); var back = Y.loadJson(kitKey(d), {}); ok = !!(back && back[KS.sea] && back[KS.sea][ki] && back[KS.sea][ki].img === u); } catch (er) { ok = false; } if (!ok) try { Y.toast('👕', '저장 공간이 모자라요', '', false); } catch (er) { } redrawCard('.d8k', kits(d)); }); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target, d = S.data; if (!t || !t.closest || !d) return; var b;
    if ((b = t.closest('[data-d8ppsel]'))) { PP.sel = b.getAttribute('data-d8ppsel'); redrawCard('.d8p', passport(d)); var nb = document.querySelector('[data-d8ppsel="' + PP.sel.replace(/"/g, '') + '"]'); if (nb) nb.focus({ preventScroll: true }); return; }
    if ((b = t.closest('[data-d8ksea]'))) { KS.sea = b.getAttribute('data-d8ksea'); redrawCard('.d8k', kits(d)); }
  });

  // ── clicks (one delegated listener; nothing runs until a desk8 button is pressed) ──
  function today(d) { return String((d && d.gameDate) || new Date().toISOString()).slice(0, 10); }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return; var d = S.data; if (!d) return; var b;
    if ((b = t.closest('[data-d8flip]'))) { var k = b.getAttribute('data-d8flip'); CARD.flip[k] = !CARD.flip[k]; var sec = b.closest('.d8c'), p = (d.squad || []).filter(function (x) { return cn(x.name) === k; })[0] || { name: k }; if (sec) { var w = document.createElement('div'); w.innerHTML = card(d, p); sec.replaceWith(w.firstChild); var nb = document.querySelector('[data-d8flip="' + k.replace(/"/g, '') + '"]'); if (nb) nb.focus({ preventScroll: true }); } return; }
    if ((b = t.closest('[data-d8lsave]'))) { var lk = b.getAttribute('data-d8lsave'), ta = b.closest('.d8l-card').querySelector('textarea'), s2 = store(d); s2.ln[lk] = { t: String(ta.value || '').slice(0, 500), at: today(d) }; var ok2 = put(d, s2); try { Y.toast('🔭', ok2 ? '점검 메모를 저장했어요' : '저장 실패 · 입력한 메모를 복사하거나 다시 저장해 주세요', '', false); } catch (er) { } if (!ok2) { ta.focus(); return; } var c3 = b.closest('.d8l-card'), w3 = document.createElement('div'); w3.innerHTML = loan(d, lk); if (c3 && w3.firstChild) c3.replaceWith(w3.firstChild); return; }
    if ((b = t.closest('.d8b summary'))) { e.preventDefault(); SB.open = !SB.open; redrawSlot(); return; }
    if ((b = t.closest('[data-d8sbo]'))) { SB.out = b.getAttribute('data-d8sbo'); SB.inn = null; redrawSlot(); return; }
    if ((b = t.closest('[data-d8sbi]'))) { SB.inn = b.getAttribute('data-d8sbi'); redrawSlot(); return; }
    if ((b = t.closest('[data-d8kdel]'))) { var kd = b.getAttribute('data-d8kdel'), stK = kitStore(d), SK = stK[KS.sea] || {}; if (SK[kd]) { delete SK[kd].img; Y.saveJson(kitKey(d), stK); } redrawCard('.d8k', kits(d)); return; }
    if ((b = t.closest('[data-d8sbq]'))) { var s3 = store(d), fx = b.getAttribute('data-fx'); var keep = s3.sub[fx] || {}; s3.sub = {}; s3.sub[fx] = keep; s3.sub[fx][b.getAttribute('data-out')] = b.getAttribute('data-d8sbq'); if (!put(d, s3)) { try { Y.toast('🔁', '교체안을 저장하지 못했어요', '', false); } catch (er) { } return; } redrawSlot(); return; }
  });
  // ⑬ ⇄ on a 후보 row (capture: the row itself opens the player window)
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-d8bp]'); if (!b) return; e.preventDefault(); e.stopPropagation(); SB.open = true; SB.inn = b.getAttribute('data-d8bp'); redrawSlot(); var bd = document.querySelector('.d8b'); if (bd) bd.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, true);
  function redrawSlot() { try { var m = S.data && S.data.liveMatch && S.data.liveMatch.match; var el = document.querySelector('.d8b'); if (!el || !m) return; var w = document.createElement('div'); w.innerHTML = subsSlot(S.data, m, m.mineHome !== false && (m.mineHome || m.home === S.data.club)); if (w.firstChild) el.replaceWith(w.firstChild); } catch (e) { } }

  css();
  try { Y.liveSlot('d8sub', subsSlot, 'stats'); } catch (e) { }
  Y.mods.desk8 = { passport: passport, kits: kits, card: card, opening: opening, openingMount: openingMount, youth: youth, shelf: shelf, fitPitch: fitPitch, compare: compare, subsSlot: subsSlot, loan: loan, race: race };
})();
