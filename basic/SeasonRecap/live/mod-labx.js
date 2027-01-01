/* Yagobi next major — 📊 Data Lab 추가 (jacob 12-04 "6개 다 좋아"). Loaded when the 우리 팀 / 선수 tab or a 📷 button is used.
   · xg     📈 xG 추세: 5경기 이동 평균 우리 xG · 실점 xG, 막대 = 실제 골, 골이 xG보다 많던 구간, 운 지표
   · net    🔗 골 연결망: 도움 → 골 화살표 (지난 경기 기록의 골 사건), 최고의 짝
   · pmap   🗺 선수 기록 지도: 같은 포지션의 리그 선수와 우리 팀을 두 기록으로 비교
   · lrank  🏅 리그 속 우리 선수: FM 리그 기록 순위 안 우리 선수 · 지난달 대비
   · snap   📷 카드 한 장을 1080×1350 PNG로 (사진 · 엠블럼 없이 이니셜만)
   Reads only what 야고비 already keeps. Writes nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_LB) return;
  var H = window.YG_LB(), esc = H.esc, num = H.num;
  var CSS = '.lc-conclusion{display:block;flex:none;font-size:18px;font-weight:800;line-height:1.34;word-break:keep-all;overflow-wrap:anywhere;color:var(--ink);margin:3px 0 7px}'
    + '.lx svg{width:100%;height:auto;display:block}.lx svg text{fill:var(--faint);font-size:11px}.lx svg .gl{stroke:var(--line)}.lx svg .nm{fill:var(--ink);font-weight:700;font-size:11.5px}'
    + '.lx-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:6px 0 0}.lx-leg i{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:5px;vertical-align:3px}'
    + '.lx-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin:0 0 10px}.lx-k{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:6px 10px;min-width:0}.lx-k span{display:block;font-size:11px;color:var(--faint)}.lx-k b{font-size:18px;font-weight:800}.lx-k em{font-style:normal;font-size:12px;color:var(--muted);margin-left:5px}'
    + '.lx-k b.up{color:var(--uic5_14_1, #3fbf7f)}.lx-k b.dn{color:var(--uic1_13_2, #e5604f)}html[data-theme="light"] .lx-k b.up{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .lx-k b.dn{color:var(--uic1_9_2, #a3241a)}'
    + '.lx-sel{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px;font-size:12px;color:var(--muted)}.lx-sel select{font:inherit;font-size:12px;padding:3px 6px;border-radius:7px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}'
    + '.lx-lg{width:18px;height:18px;object-fit:contain;flex:none}.lx-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid var(--line);font-size:13px}.lx-row:first-child{border-top:0}.lx-row b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lx-row small{color:var(--faint);font-size:12px;white-space:nowrap}.lx-row .v{font-weight:800}'
    + '.lx-two{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(220px,1fr);gap:12px}@container (max-width:700px){.lx-two{grid-template-columns:minmax(0,1fr)}}.lx-wrap{container-type:inline-size}'
    + '.lx-pr{display:grid;grid-template-columns:minmax(120px,1.1fr) minmax(0,1.6fr) 54px 46px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line);font-size:13px}.lx-pr:first-child{border-top:0}.lx-pr small{color:var(--faint);font-size:12px;margin-left:5px}'
    + '.lx-pr .bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden}.lx-pr .bar i{display:block;height:100%;border-radius:4px}.lx-pr .up{color:var(--uic5_14_1, #3fbf7f);font-weight:750}.lx-pr .dn{color:var(--uic1_13_2, #e5604f);font-weight:750}html[data-theme="light"] .lx-pr .up{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .lx-pr .dn{color:var(--uic1_9_2, #a3241a)}'
    + '.dlg-body .dlg-chips button,.dlg-body .dlg-note,.dlg-body .dlg-meta,.dlg-body .dlg-cap,.dlg-body .dlg-sum{font-size:12px}.dlg-body #dlg-base-hint{margin-top:6px}'
    + '.lx-pm.card{width:100%;max-width:640px;min-width:0;box-sizing:border-box;margin-inline:auto;--pm-gray:#a1acbb;--pm-gold:#ffac1f;--pm-text:#e3e9f2}.lx-pm .pm-sum{font-size:13px;font-weight:700;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;margin:2px 0 10px;color:var(--ink)}'
    + 'html[data-theme="light"] .lx-pm{--pm-gray:#59687c;--pm-gold:#da8200;--pm-text:#273446}.lx-pm .lx-sel,.lx-pm .lx-leg,.lx-pm .lx-row small,.lx-pm h3 small{color:var(--pm-text);font-variant-numeric:tabular-nums}.lx-pm .lx-sel label,.lx-pm .lx-leg span,.lx-pm button,.lx-pm h4,.lx-pm .pm-min{white-space:nowrap}'
    + '.lx-pm .lx-sel select{max-width:110px}.lx-pm .pm-min{border:1px solid var(--line);border-radius:7px;padding:3px 7px;background:var(--soft)}'
    + '.lx-pm .pm-pairs button.linkbtn{font:inherit;font-size:12px;font-weight:700;line-height:18px;min-height:26px;padding:3px 9px;border:1px solid var(--line);border-radius:16px;background:var(--soft);color:var(--ink);cursor:pointer}'
    + '.lx-pm .pm-pairs button:hover,.lx-pm .pm-pairs button:focus-visible{border-color:var(--pm-gold)}.lx-pm .pm-pairs button:focus-visible{outline:2px solid var(--ink);outline-offset:1px}.lx-pm .pm-pairs button[aria-pressed=true]{background:#ffb233;color:#20170b;border-color:#ffb233}'
    + '.lx-pm svg{max-width:600px;max-height:340px;margin-inline:auto}.lx-pm svg text{fill:var(--pm-text);font-size:12px;font-variant-numeric:tabular-nums}.lx-pm svg .nm{stroke:var(--panel);stroke-width:3px;fill:var(--pm-text);font-size:12px}.lx-pm [data-pid]{cursor:pointer}.lx-pm .pm-lg{fill:var(--pm-gray);background:var(--pm-gray)}.lx-pm .pm-us{fill:var(--pm-gold);background:var(--pm-gold);stroke:var(--panel);stroke-width:1.5px}'
    + '.lx-pm .pm-ref{stroke:var(--pm-gray)}.lx-pm .pm-lead{pointer-events:none;stroke:var(--pm-gold);stroke-opacity:.55}.lx-pm .lx-leg{gap:4px 12px}.lx-pm .lx-leg i{width:9px;height:9px;border-radius:50%;vertical-align:0}.lx-pm .lx-leg i.pm-line{width:14px;height:0;border-radius:0;border-top:1px dashed var(--pm-gray);vertical-align:3px}'
    + '.lx-pm summary{cursor:pointer;font-size:12px;margin-top:8px;color:var(--pm-text)}.lx-pm .pm-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,144px),1fr));gap:6px;margin-top:8px}.lx-pm .lx-box{font-size:12px;min-width:0;padding:6px 8px}.lx-pm .lx-row{font-size:12px;gap:4px;padding:4px 0}.lx-pm .lx-row small{font-size:11px}'
    + '.lx-box{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--soft)}.lx-box h4{margin:0 0 6px;font-size:13px}.lx-note{font-size:12px;color:var(--faint);margin:6px 0 0;line-height:1.5}';
  function css() { if (document.getElementById('lx-css')) return; var s = document.createElement('style'); s.id = 'lx-css'; s.textContent = CSS; document.head.appendChild(s); }
  var SNAP = '<button type="button" class="lab-snap" data-labsnap="1" title="이 카드를 이미지로 저장">📷</button>';
  function card(t, sm, inner, cls) { return '<div class="card lx ' + (cls || '') + '"><h3>' + t + (sm ? '<small>' + sm + '</small>' : '') + SNAP + '</h3>' + inner + '</div>'; }
  // Card rows are already scoped to the selected club or league. Read only the values shown,
  // never join a season total to a league denominator or re-query the current save.
  function lead(text) {
    return text && !/추정|미확인|모름|아직 없음|확인 불가/.test(text) ? '<strong class="lc-conclusion">' + esc(text) + '</strong>' : '';
  }
  const metrics = {
    ga: ['공격 포인트', '개'], rate: ['평균 평점', '점'], mins: ['출전 시간', '분'],
    young: ['22세 이하 출전 시간', '분'], vet: ['30세 이상 평균 평점', '점'],
    super: ['교체 출전', '회'], value: ['주급 하위권 평점', '점'], potm: ['경기 최우수 선수 선정', '회'],
    cc: ['90분당 기회 창출', '회'], drb: ['90분당 드리블', '회'], tkc: ['90분당 태클 성공', '회'],
    xg: ['90분당 기대 득점', '골'], 'x-dist': ['90분당 활동량', 'km'], 'x-spr': ['90분당 전력 질주', '회'],
    'x-prog': ['90분당 전진 패스', '회'], 'x-pwon': ['90분당 공 탈취', '회'],
    'x-air': ['공중볼 승률', '%p'], 'x-acc': ['유효 슈팅 비율', '%p'], 'x-fld': ['파울 유도', '회'],
    'x-wall': ['90분당 차단과 걷어내기', '회'], 'x-bigday': ['상위권 상대 평점', '점'],
    't-gf': ['경기당 득점', '골'], 't-dr': ['무승부', '경기'], 'ev-late': ['80분 이후 득점', '골'],
    'ev-sub': ['교체 투입 후 공격 포인트', '개'], form: ['최근 5경기 승점', '점']
  };
  function cardLead(c) {
    css();
    const rows=c?.rows;
    if(!rows || rows.length<2 || !rows[0] || !rows[1]) return '';
    const a=rows[0], b=rows[1], name=a.name?.trim();
    if(!name || !b.name || /^(?:[-–—?]|N\/A)$/.test(name))return '';
    const read = row => {
      const m=String(row.val).match(/^\+?(\d+(?:,\d{3})*(?:\.\d+)?)(?:분|골|무|패|점|회|번|P|km|%)?(?:<|$)/);
      return m ? Number(m[1].replace(/,/g,'')) : NaN;
    };
    const x=read(a), y=read(b), gap=+(x-y).toFixed(2);
    if(c.id==='expiry'){
      const month = r => String(c.league?r.val:r.small).match(/^(\d{4})-(\d\d)-\d\d/)?.[0].slice(0,7);
      const due=month(a), n=due?rows.filter(r=>month(r)===due).length:0;
      return n>=2?lead('명단에서 '+n+'명의 계약이 '+due.slice(0,4)+'년 '+Number(due.slice(5))+'월에 끝난다.'):'';
    }
    if(c.id==='x-age' && rows.length===4){
      const values=rows.map(read), high=Math.max(...values);
      return high>=40&&values.indexOf(high)===values.lastIndexOf(high)?
        lead('전체 출전 시간의 '+high+'%를 '+rows[values.indexOf(high)].name+' 선수가 소화했다.'):'';
    }
    if(c.id==='ours'){
      const first=rows.filter(r=>r.val==='1위').length;
      return first>=2?lead('명단에 오른 우리 선수들이 '+first+'개 부문에서 리그 선두다.'):'';
    }
    if(c.id==='steady'){
      const spread = r => /^±\d+(?:\.\d+)?$/.test(r.val)?Number(r.val.slice(1)):NaN;
      return spread(b)-spread(a)>=.05?lead(name+'의 평점 표준편차가 '+spread(a)+'점으로 가장 작았다.'):'';
    }
    if(c.id==='ev-first' && c.first){
      const [w,d,l]=c.first;
      return lead('선제골을 넣은 '+(w+d+l)+'경기 중 '+w+'경기를 이겼다.');
    }
    if(c.id==='ev-back' && c.recovered>=2)
      return lead('먼저 실점한 뒤에도 '+c.recovered+'경기에서 승점을 챙겼다.');
    if(c.id==='bigwins'){
      const margin=String(a.val).match(/^(\d+)-(\d+)$/);
      if(!margin || +margin[1]-margin[2]<3)return '';
      return lead(c.league?name+'의 '+a.val+' 승리가 가장 큰 점수 차였다.':name+'전에서 '+a.val+'로 가장 크게 이겼다.');
    }
    if(c.id==='mine'){
      const p=c.simMe?.probs;
      if(!Array.isArray(p)||!p.every(v=>Number.isFinite(v)&&v>=0&&v<=1))return '';
      const m=Math.max(...p);
      return m>=.25&&p.indexOf(m)===p.lastIndexOf(m)?lead('모의 시즌의 '+Math.round(m*100)+'%를 '+(p.indexOf(m)+1)+'위로 마쳤다.'):'';
    }
    if(!Number.isFinite(gap)||x<0||y<0||name===b.name)return '';
    if(c.metric && /^(lg|tm)\d+$/.test(c.id) && rows.length>=3 && gap>0 && gap>=.05*x &&
       /^\d+(?:\.\d+)?%?$/.test(a.val) && /^\d+(?:\.\d+)?%?$/.test(b.val) &&
       String(a.val).endsWith('%')===String(b.val).endsWith('%'))
      return lead(c.metric+' 선두 '+name+', 2위와의 차이는 '+gap+(String(a.val).endsWith('%')?'%p':'')+'이다.');
    if(c.id==='seasons' && gap>=.1)return lead(name+'의 경기당 승점이 역대 2위 기록보다 '+gap+'점 높았다.');
    if(c.id==='ev-pk' && x>=2 && !a.mine)return lead(name+'의 페널티킥 득점이 '+x+'골에 달했다.');
    if(c.id==='t-luck' && x>=3)return lead(name+'의 실제 승점이 득실로 본 기대 승점보다 '+x+'점 많다.');
    if(c.id==='x-home' && c.league && gap>=.25)
      return lead(name+'의 '+(c.venue?.away?'원정':'홈')+' 경기당 승점이 2위보다 '+gap+'점 높다.');
    if(c.id==='x-home' && !c.league && Math.abs(gap)>=.25)
      return lead((gap>0?'홈':'원정')+'에서 경기당 승점을 '+Math.abs(gap)+'점 더 따냈다.');
    if(c.id==='t-ls' && gap<=-2)return lead(name+'의 패배 횟수가 다음 팀보다 '+(-gap)+'경기 적다.');
    if(c.id==='t-ga' && gap<=-.1)return lead(name+'의 경기당 실점이 두 번째로 적은 팀보다 '+(-gap)+'골 적다.');
    if(c.id==='gpm' && gap<=-5)return lead(name+'의 득점 간격이 2위보다 '+(-gap)+'분 짧다.');
    if(c.id==='title' && gap>=5 && x<=100)return lead('모의 시즌에서 '+name+'의 우승 확률이 2위보다 '+gap+'%p 높다.');
    if(c.id==='x-prey' && x>=2)return lead(name+'전에서는 경기당 승점 '+x+'점을 따냈다.');
    if(c.id==='x-nem' && x<=1)return lead(name+'전에서는 경기당 승점이 '+x+'점에 그쳤다.');
    if(c.id==='x-xa' && x>=1)return lead(name+'의 실제 도움이 기대 도움보다 '+x+'개 적다.');
    const m=metrics[c.id];
    if(!Array.isArray(m) || gap<=0 || gap<.05*x || rows.length<3 || (a.n!=null && a.n!==1))return '';
    const scope=c.id==='potm'?'기록된 경기에서':c.league || c.id.startsWith('t-') || c.id==='form'?'리그':'우리 팀';
    return lead(scope+' '+m[0]+' 1위 '+name+', 2위보다 '+gap+m[1]+' 앞섰다.');
  }

  function games(d) {
    var L = []; try { L = (H.mcStore(d).list || []).filter(function (r) { return r && r.date && r.hs != null && !H.isFriendlyComp(r.comp); }); } catch (e) { L = []; }
    return L.map(function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, a = mh ? r.hStats : r.aStats, b = mh ? r.aStats : r.hStats;
      return { r: r, mh: mh, opp: mh ? r.away : r.home, us: +(mh ? r.hs : r['as']) || 0, th: +(mh ? r['as'] : r.hs) || 0, xf: a && a.ExpectedGoals != null ? +a.ExpectedGoals : null, xa: b && b.ExpectedGoals != null ? +b.ExpectedGoals : null }; })
      .sort(function (a, b) { return String(a.r.date).localeCompare(String(b.r.date)); });
  }

  // ═════ 📈 xG 추세 ═════
  var XN = 5;
  function xg(d) {
    css();
    var G = games(d).filter(function (g) { return g.xf != null && g.xa != null; });
    if (G.length < 4) return card('📈 xG 추세', '경기마다 저장한 우리 xG · 실점 xG', '<p class="empty">야고비가 본 경기가 4경기 이상 쌓이면 그려져요 (지금 ' + G.length + '경기).</p>');
    var n = G.length, ma = function (k, i) { var s = 0, c = 0; for (var j = Math.max(0, i - XN + 1); j <= i; j++) { s += G[j][k]; c++; } return s / c; };
    var W = 760, Ht = 300, L0 = 36, R0 = 12, T0 = 12, B0 = 30, mx = Math.max(2, Math.ceil(Math.max.apply(null, G.map(function (g, i) { return Math.max(ma('xf', i), ma('xa', i), ma('us', i)); })) * 2) / 2);
    var x = function (i) { return L0 + (n === 1 ? 0 : i / (n - 1)) * (W - L0 - R0); }, y = function (v) { return T0 + (1 - v / mx) * (Ht - T0 - B0); };
    var s = '';
    for (var v = 0; v <= mx + 1e-9; v += 0.5) s += '<line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '"' + (v % 1 ? ' stroke-dasharray="2 4"' : '') + '/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
    // lucky stretches: 5-game goals above 5-game xG by 0.4+ per game
    var run = null, bands = [];
    G.forEach(function (g, i) { var luck = ma('us', i) - ma('xf', i) >= 0.4 && i >= XN - 1; if (luck && run == null) run = i; if ((!luck || i === n - 1) && run != null) { bands.push([run, luck ? i : i - 1]); run = null; } });
    bands.forEach(function (b) { var a = x(b[0]) - 6, w = Math.max(12, x(b[1]) - x(b[0]) + 12); s += '<rect x="' + a + '" y="' + T0 + '" width="' + w + '" height="' + (Ht - T0 - B0) + '" fill="rgba(240,180,60,.10)" stroke="rgba(240,180,60,.45)" stroke-dasharray="3 3"/>'; });
    var bw = Math.max(3, Math.min(12, (W - L0 - R0) / n * 0.5));
    G.forEach(function (g, i) { var h = Math.min(g.us, mx) / mx * (Ht - T0 - B0) * 0.4; s += '<rect x="' + (x(i) - bw / 2).toFixed(1) + '" y="' + (Ht - B0 - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="rgba(148,163,184,.28)"><title>' + esc(H.md(g.r.date) + ' ' + g.opp + ' ' + g.us + '-' + g.th + ' · xG ' + g.xf.toFixed(2) + ' : ' + g.xa.toFixed(2)) + '</title></rect>'; });
    var path = function (k) { return G.map(function (g, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(ma(k, i)).toFixed(1); }).join(' '); };
    s += '<path d="' + path('xa') + '" fill="none" stroke="#e5604f" stroke-width="2.6" stroke-linejoin="round"/><path d="' + path('xf') + '" fill="none" stroke="#3fbf7f" stroke-width="2.8" stroke-linejoin="round"/>';
    var step = Math.max(1, Math.ceil(n / 8)); G.forEach(function (g, i) { if (i % step === 0 || i === n - 1) s += '<text x="' + x(i) + '" y="' + (Ht - 10) + '" text-anchor="middle">' + esc(H.md(g.r.date)) + '</text>'; });
    var sum = function (k, a) { return a.reduce(function (t, g) { return t + g[k]; }, 0); }, last = G.slice(-5);
    var atk = sum('us', G) - sum('xf', G), def = sum('xa', G) - sum('th', G), rec = sum('us', last) - sum('xf', last);
    var sg = function (v) { return (v > 0 ? '+' : '') + v.toFixed(1); }, cl = function (v) { return v >= 0 ? 'up' : 'dn'; };
    var say = Number.isFinite(rec) && Math.abs(rec)>=1 ? lead('최근 '+last.length+'경기에서 기대 득점보다 '+Math.abs(rec).toFixed(1)+'골 '+(rec>0?'더':'덜')+' 넣었다.') : '';
    var kp = '<div class="lx-kp"><div class="lx-k"><span>xG (' + n + '경기)</span><b>' + sum('xf', G).toFixed(1) + '</b><em>골 ' + sum('us', G) + '</em></div><div class="lx-k"><span>실점 xG</span><b>' + sum('xa', G).toFixed(1) + '</b><em>실점 ' + sum('th', G) + '</em></div>'
      + '<div class="lx-k"><span>🍀 공격 운 (골 − xG)</span><b class="' + cl(atk) + '">' + sg(atk) + '</b></div><div class="lx-k"><span>🧤 수비 운 (xG − 실점)</span><b class="' + cl(def) + '">' + sg(def) + '</b></div><div class="lx-k"><span>최근 ' + last.length + '경기 운</span><b class="' + cl(rec) + '">' + sg(rec) + '</b></div></div>';
    var chips = '<div class="lx-sel">이동 평균 <select data-lxn="1">' + [3, 5, 10].map(function (k) { return '<option value="' + k + '"' + (k === XN ? ' selected' : '') + '>' + k + '경기</option>'; }).join('') + '</select></div>';
    return card('📈 xG 추세', XN + '경기 이동 평균 · 막대 = 실제 골 · 야고비가 본 경기', say + kp + chips + '<svg viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="xG 추세">' + s + '</svg>'
      + '<div class="lx-leg"><span><i style="background:var(--uic5_14_1, #3fbf7f)"></i>우리 xG</span><span><i style="background:var(--uic1_13_2, #e5604f)"></i>실점 xG</span><span><i style="background:rgba(var(--uic3_16_1r, 240, 180, 60), .6);height:9px"></i>골이 xG보다 많던 구간</span></div>', 'lx-xg wide');
  }

  // ═════ 🔗 골 연결망 ═════
  function net(d) {
    css();
    var G = games(d), pairs = {}, goals = {}, solo = {}, nG = 0, nA = 0;
    G.forEach(function (g) { (g.r.ev || []).forEach(function (e) { if (!e || e.k !== 'goal' || !!e.home !== g.mh || e.og || !e.who) return; nG++; goals[e.who] = (goals[e.who] || 0) + 1; if (e.ast && e.ast !== e.who) { nA++; var k = e.ast + '→' + e.who; pairs[k] = (pairs[k] || 0) + 1; goals[e.ast] = goals[e.ast] || 0; } else solo[e.who] = (solo[e.who] || 0) + 1; }); });
    var P = Object.keys(pairs).map(function (k) { var a = k.split('→'); return { a: a[0], b: a[1], n: pairs[k] }; }).sort(function (a, b) { return b.n - a.n; });
    if (P.length < 2) return card('🔗 골 연결망', '누가 누구 골을 도왔나', '<p class="empty">도움이 붙은 골이 쌓이면 그려져요 (지금 ' + nA + '골).</p>');
    var E = P.slice(0, 18), who = {}; E.forEach(function (e) { who[e.a] = 1; who[e.b] = 1; });
    var N = Object.keys(who).sort(function (a, b) { return (goals[b] || 0) - (goals[a] || 0); }).slice(0, 12), idx = {}; N.forEach(function (n0, i) { idx[n0] = i; });
    E = E.filter(function (e) { return idx[e.a] != null && idx[e.b] != null; });
    var W = 640, Ht = 440, cx = W / 2, cy = Ht / 2 - 4, R = 165, pos = N.map(function (n0, i) { if (i === 0) return [cx, cy]; var t = (i - 1) / (N.length - 1) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(t) * R * 1.25, cy + Math.sin(t) * R]; });
    var rad = function (n0) { return 13 + Math.min(16, (goals[n0] || 0) * 1.1); }, mxn = E.length ? E[0].n : 1, s = '<defs><marker id="lxa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--uin28, #94a3b8)"/></marker><marker id="lxb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--uic1_13_2, #ef5b4b)"/></marker></defs>';
    E.slice().reverse().forEach(function (e) {
      var A = pos[idx[e.a]], B = pos[idx[e.b]], dx = B[0] - A[0], dy = B[1] - A[1], dd = Math.hypot(dx, dy) || 1, rb = rad(e.b) + 4, ex = B[0] - dx / dd * rb, ey = B[1] - dy / dd * rb, mx0 = (A[0] + ex) / 2 - dy * 0.1, my0 = (A[1] + ey) / 2 + dx * 0.1, top = e.n >= Math.max(3, mxn * 0.6);
      s += '<path d="M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + 'Q' + mx0.toFixed(1) + ' ' + my0.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + '" fill="none" stroke="' + (top ? '#ef5b4b' : '#94a3b8') + '" stroke-opacity="' + (top ? 0.85 : 0.45) + '" stroke-width="' + Math.min(1.2 + e.n * 1.2, 1.4 + 10 * e.n / mxn).toFixed(1) + '" marker-end="url(#' + (top ? 'lxb' : 'lxa') + ')"><title>' + esc(H.lastName(e.a) + ' → ' + H.lastName(e.b) + ' ' + e.n + '골') + '</title></path>';
      if (e.n >= 2) s += '<text x="' + mx0.toFixed(1) + '" y="' + (my0 - 4).toFixed(1) + '" text-anchor="middle" class="nm" style="fill:' + (top ? 'var(--uic1_16_1, #f59e8b)' : 'var(--muted)') + '" stroke="var(--panel)" stroke-width="4" paint-order="stroke">' + e.n + '</text>';
    });
    N.forEach(function (n0, i) { var p = pos[i], r = rad(n0); s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + r.toFixed(1) + '" fill="var(--panel)" stroke="' + (i === 0 ? '#f2c14e' : 'var(--line)') + '" stroke-width="2.5"/><text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" text-anchor="middle" class="nm">' + (goals[n0] || 0) + '</text><text x="' + p[0].toFixed(1) + '" y="' + (i === 0 ? p[1] - r - 7 : p[1] + r + 14).toFixed(1) + '" text-anchor="middle" class="nm" stroke="var(--panel)" stroke-width="4" paint-order="stroke">' + esc(H.lastName(n0)) + '</text>'; });
    var top3 = P.slice(0, 5).map(function (e, i) { return '<div class="lx-row"><span class="v" style="width:16px">' + (i + 1) + '</span><b>' + esc(H.lastName(e.a)) + ' → ' + esc(H.lastName(e.b)) + '</b><span class="v">' + e.n + '골</span></div>'; }).join('');
    var star = N[0], sg = 0, from = {}; P.forEach(function (e) { if (e.b === star) { sg += e.n; from[e.a] = e.n; } });
    var f2 = Object.keys(from).sort(function (a, b) { return from[b] - from[a]; }).slice(0, 2), f2n = f2.reduce(function (t, k) { return t + from[k]; }, 0), sG = goals[star] || 1;
    var side = '<div class="lx-box"><h4>🤝 최고의 짝 <small style="color:var(--faint);font-weight:500">도움 → 골</small></h4>' + top3 + '</div>'
      + '<p class="lx-note">' + esc(H.lastName(star)) + ' 골의 <b>' + Math.round(f2n * 100 / sG) + '%</b>가 ' + esc(f2.map(H.lastName).join(' · ')) + '에게서 · 도움 없이 넣은 골 <b>' + (nG - nA) + '</b>개 · 도움 붙은 골 ' + nA + ' / ' + nG + '</p>';
    var together = P[0].n>=2 && P[0].n>P[1].n ? lead('도움이 붙은 '+nA+'골 중 '+P[0].n+'골이 '+P[0].a+'의 패스와 '+P[0].b+'의 마무리로 나왔다.') : '';
    return card('🔗 골 연결망', '선이 굵을수록 많이 · 화살표 = 도움 → 골 · 원 안 숫자 = 골', together + '<div class="lx-wrap"><div class="lx-two"><svg viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="골 연결망">' + s + '</svg><div>' + side + '</div></div></div><p class="lx-note">FM이 도움을 붙인 골만 선으로 이어요 · 야고비가 본 경기 (' + G.length + '경기)</p>', 'lx-net wide');
  }

  // ═════ 🗺 선수 기록 지도 ═════
  var PM = { x: 'drb', y: 'kp', pos: '' };
  var PM_GROUPS = { '': '전체 포지션', CB: '센터백', FB: '풀백·윙백', CM: '중미·수미', W: '윙어', AM: '공미', ST: '공격수', WA: '윙어·공미' };
  var PAIRS = [['shots', 'kp'], ['xg', 'xa'], ['tkc', 'int'], ['drb', 'prog'], ['hdc', 'tkc']];
  function pmap(d, api) {
    css();
    // Only use the room's career/date-checked memory snapshot, including on local filter changes.
    api = api || H.labLeague(d);
    var base = api.base || {}, rows = Array.isArray(base.p) ? base.p : [], seen = {}, pool = [], lab = {};
    function match(g) { return !!g && (!PM.pos || g === PM.pos || (PM.pos === 'WA' && (g === 'W' || g === 'AM'))); }
    rows.forEach(function (r, i) {
      if (!Array.isArray(r) || !Number.isFinite(r[1]) || r[1] < 450 || !/^(CB|FB|CM|W|AM|ST)$/.test(r[0])) return;
      api.keys.forEach(function (k, j) { if (Number.isFinite(r[j + 3])) seen[k] = true; });
      if (match(r[0])) pool.push(i);
    });
    var M = H.LAB_M.filter(function (m) { return !rows.length || seen[m[0]]; });
    M.forEach(function (m) { lab[m[0]] = m[1]; });
    function wrap(body, unit) { return card('🗺 선수 기록 지도', unit || '90분당', body, 'lx-pm wide'); }
    if (M.length < 2) return wrap('<p class="empty">비교할 수 있는 리그 기록이 두 가지 이상 쌓이면 그려져요.</p>');
    // If a missing FM property was dropped, pick two available axes, never replace it with zero.
    function pick(key, other) { return lab[key] && key !== other ? key : M.find(function (m) { return m[0] !== other; })[0]; }
    PM.x = pick(PM.x, PM.y); PM.y = pick(PM.y, PM.x);
    var X = PM.x, Y0 = PM.y, ix = api.keys.indexOf(X) + 3, iy = api.keys.indexOf(Y0) + 3;
    var dots = pool.filter(function (i) { return Number.isFinite(rows[i][ix]) && Number.isFinite(rows[i][iy]); });
    if (base.ours && !dots.some(function (i) { return i >= base.ours; })) dots = []; // team-only pairs are not a league comparison
    var pts = H.labPlayers(d).filter(function (z) {
      return z.has && z.p.minutes >= 450 && !z.p.keeper && match(api.group(z.p)) && Number.isFinite(z.v[X]) && Number.isFinite(z.v[Y0]);
    }).sort(function (a, b) { return b.p.minutes - a.p.minutes; });
    var sampled = Object.keys(base.n || {}).reduce(function (n, g) { return n + base.n[g]; }, 0) > rows.length;
    // Thinned snapshots carry whole-league sums. Each axis has its own denominator
    // because individual player stats can be absent. Never average group averages.
    function fullMean(key) {
      if (!sampled || !base.sums) return null;
      var sum = 0, count = 0;
      Object.keys(base.n).filter(match).forEach(function (g) {
        var v = (base.sums[g] || {})[key], n = ((base.counts || {})[g] || {})[key] || base.n[g];
        if (Number.isFinite(v) && Number.isFinite(n) && n > 0) { sum += v; count += n; }
      });
      return count ? sum / count : null;
    }
    var meanX = fullMean(X), meanY = fullMean(Y0), full = meanX != null && meanY != null;
    var league = dots.length > 0 || full;
    var ref = league ? (sampled && !full ? '리그 표본 평균' : '리그 평균') : '팀 중앙값';
    var note = league || !pts.length ? '' : '<p class="lx-note">' + (rows.length ? '이 조건에 맞는 리그 기록이 없어 우리 팀만 표시해요.' : '우리 팀만 표시해요.') + '</p>';
    function select(k, label, items) {
      return '<label>' + label + ' <select data-lxpm="' + k + '" aria-label="' + label + '">' + items.map(function (m) {
        return '<option value="' + m[0] + '"' + (m[0] === PM[k] ? ' selected' : '') + '>' + esc(m[1]) + '</option>';
      }).join('') + '</select></label>';
    }
    var bar = '<div class="lx-sel">' + select('pos', '위치', Object.keys(PM_GROUPS).map(function (k) { return [k, PM_GROUPS[k]]; }))
      + select('x', '가로', M) + select('y', '세로', M) + '<b class="pm-min">450분+</b></div>'
      + '<div class="lx-sel pm-pairs" role="group" aria-label="기록 조합">' + PAIRS.filter(function (p) { return lab[p[0]] && lab[p[1]]; }).map(function (p) {
        return '<button type="button" class="linkbtn" aria-pressed="' + (p[0] === X && p[1] === Y0) + '" data-lxpair="' + p.join(',') + '">' + esc(lab[p[0]] + ' × ' + lab[p[1]]) + '</button>';
      }).join('') + '</div>';
    if (!pts.length && !dots.length) return wrap(bar + '<p class="empty">이 조건에서 두 기록이 모두 있는 선수가 없어요.</p>' + note);
    function fmt(k, n) { return k === 'pcp' ? num(n, 1) + '%' : num(n, 2); }
    function axis(key, index, start, end, mean) {
      // p already includes our qualifying players. Include them in the paired mean exactly once.
      var a = dots.map(function (i) { return rows[i][index]; }), b = pts.map(function (z) { return z.v[key]; });
      var values = a.concat(b), n = b.length;
      if (!league) b.sort(function (l, r) { return l - r; });
      var mid = full ? mean : league ? a.reduce(function (v, t) { return v + t; }, 0) / a.length : (b[(n - 1) >> 1] + b[n >> 1]) / 2;
      values.push(mid);
      var pct = key === 'pcp', lo = pct ? Math.max(0, Math.floor((Math.min.apply(null, values) - 2) / 10) * 10) : 0;
      var span = Math.max(0.04, (Math.max.apply(null, values) - lo) * 1.08);
      var unit = Math.pow(10, Math.floor(Math.log10(span / 4)));
      var step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(function (v) { return 4 * unit * v >= span; }) * unit;
      if (pct) step = (100 - lo) / 4;
      return { mid: mid, label: lab[key] + (pct ? ' (%)' : ' / 90분'),
        at: function (v) { return start + (end - start) * (v - lo) / (4 * step); },
        tick: function (i) { return String(+(lo + i * step).toFixed(3)); } };
    }
    var L = 54, R = 580, T = 17, B = 296, ax = axis(X, ix, L, R, meanX), ay = axis(Y0, iy, B, T, meanY);
    var mx = ax.at(ax.mid).toFixed(1), my = ay.at(ay.mid).toFixed(1), s = '';
    for (var k = 0; k <= 4; k++) {
      var x = L + (R - L) * k / 4, y = B - (B - T) * k / 4;
      s += '<line class="gl" x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + B + '"/><text x="' + x + '" y="316" text-anchor="middle">' + ax.tick(k) + '</text>'
        + '<line class="gl" x1="' + L + '" x2="' + R + '" y1="' + y + '" y2="' + y + '"/><text x="43" y="' + (y + 4) + '" text-anchor="end">' + ay.tick(k) + '</text>';
    }
    s += '<text x="317" y="335" text-anchor="middle">' + esc(ax.label) + '</text><text transform="translate(11 157) rotate(-90)" text-anchor="middle">' + esc(ay.label) + '</text>'
      + '<g class="pm-ref" stroke-dasharray="4 4"><line x1="' + mx + '" x2="' + mx + '" y1="' + T + '" y2="' + B + '"/>'
      + '<line x1="' + L + '" x2="' + R + '" y1="' + my + '" y2="' + my + '"/></g>';
    dots.forEach(function (i) {
      if (i < base.ours) return; // first rows are our own players, drawn in amber below
      var r = rows[i];
      s += '<circle class="pm-lg" cx="' + ax.at(r[ix]).toFixed(1) + '" cy="' + ay.at(r[iy]).toFixed(1) + '" r="3" fill-opacity=".35"><title>' + esc(r[2] || '리그 선수') + '</title></circle>';
    });
    var q = { both: [], y: [], x: [] }, labels = '', placed = [];
    pts.forEach(function (z) {
      var vx = z.v[X], vy = z.v[Y0], hx = vx > ax.mid, hy = vy > ay.mid;
      if (hx && hy) q.both.push(z); else if (hy) q.y.push(z); else if (hx) q.x.push(z);
      z.px = ax.at(vx); z.py = ay.at(vy);
      placed.push([z.px - 7, z.py - 7, z.px + 7, z.py + 7]);
      s += '<circle class="pm-us" cx="' + z.px.toFixed(1) + '" cy="' + z.py.toFixed(1) + '" r="5.8" data-pid="' + esc(z.p.name) + '"><title>'
        + esc(H.cleanName(z.p.name) + ' · ' + lab[X] + ' ' + fmt(X, vx) + ' · ' + lab[Y0] + ' ' + fmt(Y0, vy)) + '</title></circle>';
    });
    // Try both sides and nearby rows. Leader lines preserve exact values when players share a point.
    pts.forEach(function (z) {
      var nm = H.lastName(z.p.name), px = z.px, py = z.py;
      if (Array.from(nm).length > 14) nm = Array.from(nm).slice(0, 13).join('') + '…';
      var w = Array.from(nm).reduce(function (t, ch) { return t + (/[\u2e80-\uffff]/.test(ch) ? 12 : 8); }, 3);
      for (var j = 0; j < 35; j++) {
        var cy = py + (j % 2 ? -1 : 1) * Math.ceil(j / 2) * 17;
        if (cy < T - 4 || cy > B) continue;
        for (var side = 1; side >= -1; side -= 2) {
          var x1 = side > 0 ? px + 9 : px - 9 - w, x2 = x1 + w;
          if (x1 < L || x2 > R + 10 || placed.some(function (b) { return x1 < b[2] && x2 > b[0] && cy - 8 < b[3] && cy + 8 > b[1]; })) continue;
          placed.push([x1, cy - 8, x2, cy + 8]);
          var tx = (side > 0 ? x1 : x2).toFixed(1);
          if (j) labels += '<line class="pm-lead" x1="' + px.toFixed(1) + '" y1="' + py.toFixed(1) + '" x2="' + tx + '" y2="' + cy.toFixed(1) + '"/>';
          labels += '<text class="nm" x="' + tx + '" y="' + (cy + 4).toFixed(1) + '" text-anchor="' + (side > 0 ? 'start' : 'end') + '" paint-order="stroke" data-pid="' + esc(z.p.name) + '">' + esc(nm) + '</text>';
          return;
        }
      }
    });
    var best = q.both.slice(0, 2).map(function (z) { return H.lastName(z.p.name); }).join(' · ');
    var summary = !pts.length ? '이 조건에 맞는 우리 선수가 없어요.' : '두 기록 모두 ' + ref + ' 초과  ·  ' + (best || '없음') + (q.both.length > 2 ? ' 외 ' + (q.both.length - 2) + '명' : '');
    var leg = '<div class="lx-leg"><span><i class="pm-us"></i>우리 팀 ' + pts.length + '명</span>'
      + (dots.length ? '<span><i class="pm-lg"></i>리그 ' + (sampled ? '표본 ' : '') + dots.length + '명</span>' : '')
      + '<span><i class="pm-line"></i>' + ref + '  ' + fmt(X, ax.mid) + ' · ' + fmt(Y0, ay.mid) + '</span></div>';
    function list(title, a) {
      return '<div class="lx-box"><h4>' + esc(title) + '</h4>' + (a.slice(0, 3).map(function (z) {
        return '<div class="lx-row" data-pid="' + esc(z.p.name) + '"><b>' + esc(H.lastName(z.p.name)) + '</b><small>' + fmt(X, z.v[X]) + ' · ' + fmt(Y0, z.v[Y0]) + '</small></div>';
      }).join('') || '<span>없음</span>') + '</div>';
    }
    var groups = pts.length ? '<details><summary>구역별 우리 선수</summary><div class="pm-groups">' + list('둘 다 높음', q.both) + list('↑ ' + lab[Y0], q.y) + list(lab[X] + ' →', q.x) + '</div></details>' : '';
    var conclusion = pts.length>=3 && q.both.length>0 ? lead('우리 팀 '+pts.length+'명 중 '+q.both.length+'명이 '+lab[X]+'·'+lab[Y0]+' 모두 '+ref+'보다 높았다.') : '';
    return wrap((conclusion || '<p class="pm-sum" title="' + esc(summary) + '">' + esc(summary) + '</p>') + bar
      + '<svg viewBox="0 0 600 340" role="img" aria-label="' + esc('선수 기록 지도 · ' + ax.label + ' × ' + ay.label + ' · 점선은 ' + ref) + '">' + s + labels + '</svg>'
      + leg + note + groups, PM_GROUPS[PM.pos] + ' · 450분 이상');
  }

  // ═════ 🏅 리그 속 우리 선수 ═════
  var LR = { t: null };
  // pface-v1: crest of the row's club; another club's player gets the pack face over it when there is one
  function lrPic(r) {
    var src = r.logo != null && Y.logoSrc ? Y.logoSrc(r.logo, r.team) : null; if (!src) return '';
    var im = '<img class="lx-lg" loading="lazy" src="' + esc(src) + '" alt="" onerror="this.remove()">';
    if (!(Number.isSafeInteger(r.id) && r.id > 0)) return im; if (Y.pface) Y.pface();
    return '<span data-ofid="' + r.id + '">' + im + '</span>';
  }
  function lrank(d) {
    css();
    var B = ((d.stats && d.stats.league) || []).filter(function (b) { return b && b.title && (b.rows || []).length; });
    if (!B.length) return card('🏅 리그 속 우리 선수', 'FM 리그 기록 순위', '<p class="empty">FM 리그 기록 화면의 순위를 읽으면 나와요.</p>');
    var S = H.loadJson(H.careerKey(d, 'lgrank'), null), mon = String(d.gameDate || '').slice(0, 7), prevK = S && S.season === d.season ? Object.keys(S.m || {}).filter(function (k) { return k < mon; }).sort().pop() : null, prev = prevK ? S.m[prevK] : null;
    var best = B.map(function (b) { var i = -1; b.rows.some(function (r, j) { if (r.mine) { i = j; return true; } return false; }); return { b: b, i: i, r: i >= 0 ? b.rows[i] : null }; });
    var rows = best.map(function (z) {
      var n = z.b.rows.length, rk = z.i + 1, w = z.r ? Math.round((n - z.i) / n * 100) : 0, was = z.r && prev ? prev[z.b.title + '|' + z.r.name] : null, mv = was ? was - rk : null;
      var col = z.r ? (rk <= 3 ? '#e0a92e' : rk <= 6 ? '#3fbf7f' : '#4f8dff') : 'transparent';
      return '<div class="lx-pr"><span><b>' + esc(z.b.title) + '</b>' + (z.r ? '<small>' + esc(H.cleanName(z.r.name)) + '</small>' : '') + '</span><div class="bar"><i style="width:' + w + '%;background:' + col + '"></i></div><b>' + (z.r ? rk + '위' : '<small style="margin:0">순위 밖</small>') + '</b><span class="' + (mv > 0 ? 'up' : mv < 0 ? 'dn' : '') + '">' + (mv ? (mv > 0 ? '▲' : '▼') + Math.abs(mv) : z.r ? '–' : '') + '</span></div>';
    }).join('');
    var cur = B.filter(function (b) { return b.title === LR.t; })[0] || B.filter(function (b) { return /골|득점/.test(b.title); })[0] || B[0], leader = cur.rows[0];
    var tb = '<div class="lx-sel">' + B.map(function (b) { return '<button type="button" class="ghost" data-lxlr="' + esc(b.title) + '" style="padding:3px 8px;font-size:12px' + (b === cur ? ';border-color:var(--acc);color:var(--ink)' : '') + '">' + esc(b.title) + '</button>'; }).join('') + '</div>'
      + cur.rows.map(function (r, i) { return '<div class="lx-row"' + (r.mine ? ' style="background:color-mix(in srgb,var(--acc) 10%,transparent);border-radius:6px;padding-left:6px"' : '') + '><span class="v" style="width:18px">' + (i + 1) + '</span>' + lrPic(r) + '<b>' + esc(H.cleanName(r.name)) + ' <small>' + esc(r.team || '') + '</small></b><span class="v">' + esc(r.text != null ? r.text : r.value) + '</span></div>'; }).join('');
    var inTop = best.filter(function (z) { return z.r && z.i < 10; }).length, first = best.filter(function (z) { return z.i === 0; }).length;
    var summary = B.length>=3 && first>0 ? lead('리그 기록 '+B.length+'개 항목 중 '+first+'개에서 우리 선수가 1위에 올랐다.') : '';
    return card('🏅 리그 속 우리 선수', 'FM 리그 기록 순위 · 항목마다 우리 팀 최고 순위 · ▲▼ 지난달', summary + '<div class="lx-kp"><div class="lx-k"><span>TOP ' + (B[0].rows.length) + ' 안</span><b>' + inTop + '</b><em>/ ' + B.length + '개 항목</em></div><div class="lx-k"><span>리그 1위</span><b>' + first + '</b><em>개 항목</em></div>' + (leader && !leader.mine ? '<div class="lx-k"><span>' + esc(cur.title) + ' 1위</span><b style="font-size:14px">' + esc(H.cleanName(leader.name)) + '</b><em>' + esc(leader.text != null ? leader.text : leader.value) + '</em></div>' : '') + '</div>'
      + '<div class="lx-wrap"><div class="lx-two"><div>' + rows + '</div><div class="lx-box">' + tb + '</div></div></div><p class="lx-note">FM이 보여 주는 상위 ' + B[0].rows.length + '명 안에 없으면 "순위 밖" · 지난달 순위는 야고비가 달마다 기억해요</p>', 'lx-lr wide');
  }

  // ═════ 📷 snap ═════
  var PROPS = ['display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'min-width', 'max-width', 'margin', 'padding', 'border', 'border-radius', 'box-sizing', 'background', 'background-color', 'background-image', 'color', 'font', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'white-space', 'overflow', 'text-overflow', 'opacity', 'gap', 'grid-template-columns', 'grid-template-rows', 'grid-column', 'align-items', 'align-content', 'justify-content', 'justify-items', 'flex', 'flex-direction', 'flex-wrap', 'vertical-align', 'fill', 'stroke', 'stroke-width', 'stroke-opacity', 'fill-opacity', 'stroke-dasharray', 'box-shadow', 'text-decoration', 'font-variant-numeric', 'transform', 'clip-path', 'object-fit', 'object-position', 'place-items', 'z-index'];
  function inline(src, dst) {
    var cs = getComputedStyle(src), st = ''; PROPS.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) st += p + ':' + v + ';'; }); dst.setAttribute('style', st);
    for (var i = 0, a = src.children, b = dst.children; i < a.length && i < b.length; i++) inline(a[i], b[i]);
  }
  function snap(el) {
    try {
      // a wide card is laid out at 660px for the shot (its two columns stack), then put back in the same task, so nothing flashes
      var w0 = el.getBoundingClientRect().width, nar = w0 > 720 && !el.querySelector('.imlm-panel'), keep = el.style.width; if (nar) el.style.width = '660px';
      var box = el.getBoundingClientRect(), w = Math.ceil(box.width), h = Math.ceil(box.height), c0 = el.cloneNode(true);
      try { inline(el, c0); } finally { if (nar) el.style.width = keep; }
      [].forEach.call(c0.querySelectorAll('.lab-snap, .lc-snap, .lc-pin, .lc-more, .lq-x, select, button.linkbtn, [data-lxpos], [data-lxlr]'), function (x) { if (x.tagName === 'SELECT') { var t = document.createElement('b'); t.textContent = x.options[x.selectedIndex] ? x.options[x.selectedIndex].text : ''; x.replaceWith(t); } else x.remove(); });
      // A cloned canvas has no pixels. Keep the paths at the exact size used by the dots.
      var sky = el.querySelector('.imlm-sky canvas'), copy = c0.querySelector('.imlm-sky canvas');
      if (sky && copy && sky.width && sky.height) {
        var field = document.createElement('div');
        field.style.cssText = copy.style.cssText;
        field.style.background = 'url("' + sky.toDataURL() + '") center / 100% 100% no-repeat';
        copy.replaceWith(field);
        c0.querySelectorAll('.imlm-dot img,.imlm-bar').forEach(function (e) { e.remove(); });
        c0.querySelectorAll('.imlm-dot span').forEach(function (e) { e.hidden = false; e.style.display = 'inline'; });
        c0.querySelectorAll('.imlm-panel style').forEach(function (e) { e.remove(); });
      }
      // no photos or crests in a shared image: initials only
      [].forEach.call(c0.querySelectorAll('img'), function (im) { var sp = document.createElement('span'), nm = String(im.getAttribute('alt') || im.closest('[data-pid]') && im.closest('[data-pid]').getAttribute('data-pid') || '').replace(/[^A-Za-z가-힣 ]/g, ''); sp.textContent = nm.split(' ').filter(Boolean).map(function (q) { return q[0]; }).join('').slice(0, 2).toUpperCase(); sp.setAttribute('style', (im.getAttribute('style') || '') + ';display:inline-grid;place-items:center;width:' + (im.offsetWidth || 22) + 'px;height:' + (im.offsetHeight || 22) + 'px;border-radius:50%;background:var(--uin13, #2a3344);color:var(--uin35, #cbd5e1);font:800 9px sans-serif'); im.replaceWith(sp); });
      c0.style.margin = '0'; c0.style.transform = 'none';
      var OW = 1080, OH = 1350, pad = 60, sc = Math.min((OW - pad * 2) / w, (OH - pad * 2 - 70) / h), bg = getComputedStyle(document.body).backgroundColor || '#0b0f16';
      var wrap = '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + OW + 'px;height:' + OH + 'px;background:' + bg + ';display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:' + getComputedStyle(document.body).fontFamily.replace(/"/g, "'") + '">' + (Y.mods.labcard && c0.classList.contains('opc') ? '<style>' + Y.mods.labcard.font + '</style>' : '') + '<div style="width:' + w + 'px;height:' + h + 'px;transform:scale(' + sc.toFixed(3) + ');transform-origin:center">' + new XMLSerializer().serializeToString(c0) + '</div>'
        + '<div style="position:absolute;bottom:34px;left:0;right:0;text-align:center;color:var(--uin27, #8b95a5);font:700 22px sans-serif;letter-spacing:.08em">YAGOBI DATA LAB · ' + esc(String((H.state.data || {}).gameDate || '').replace(/-/g, '.')) + '</div></div>';
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + OW + '" height="' + OH + '"><foreignObject x="0" y="0" width="100%" height="100%">' + wrap + '</foreignObject></svg>';
      var img = new Image();
      img.onload = function () {
        try { var cv = document.createElement('canvas'); cv.width = OW; cv.height = OH; cv.getContext('2d').drawImage(img, 0, 0); cv.toBlob(function (blob) { if (!blob) return fail(); var a = document.createElement('a'), t = (el.querySelector('h4, h3') || {}).textContent || 'card'; a.href = URL.createObjectURL(blob); a.download = 'Yagobi_DataLab_' + String(t).replace(/[📷⤢]|크게/g, '').replace(/[^0-9A-Za-z가-힣]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); try { H.toast('📷', '이미지로 저장했어요', '다운로드 폴더를 확인해 주세요. (1080×1350)', false); } catch (e) { } }, 'image/png'); } catch (e) { fail(); }
      };
      img.onerror = fail; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch (e) { fail(); }
    function fail() { try { H.toast('📷', '이미지를 만들지 못했어요', '이 카드는 저장할 수 없어요. 다른 카드로 해 주세요.', false); } catch (e) { } }
  }

  // ═════ events ═════
  function swap(sel, html) { var c = document.querySelector(sel); if (!c) return; var t = document.createElement('div'); t.innerHTML = html; c.replaceWith(t.firstChild); }
  document.addEventListener('change', function (e) {
    var t = e.target, d = H.state.data; if (!d || !t.getAttribute) return;
    if (t.getAttribute('data-lxn')) { XN = +t.value || 5; swap('.lx-xg', xg(d)); }
    else if (t.getAttribute('data-lxpm')) {
      var key = t.getAttribute('data-lxpm'), other = key === 'x' ? 'y' : 'x';
      if (key !== 'pos' && t.value === PM[other]) PM[other] = PM[key];
      PM[key] = t.value; swap('.lx-pm', pmap(d));
      var next = document.querySelector('.lx-pm [data-lxpm="' + key + '"]'); if (next) next.focus({ preventScroll: true });
    }
  });
  document.addEventListener('click', function (e) {
    var b, d = H.state.data; if (!d || !e.target.closest) return;
    if ((b = e.target.closest('[data-lxpair]'))) { var p = b.getAttribute('data-lxpair').split(','); PM.x = p[0]; PM.y = p[1]; swap('.lx-pm', pmap(d)); }
    else if ((b = e.target.closest('[data-lxlr]'))) { LR.t = b.getAttribute('data-lxlr'); swap('.lx-lr', lrank(d)); }
  });
  Y.mods.labx = { cardLead: cardLead, xg: xg, net: net, pmap: pmap, lrank: lrank, snap: snap };
})();
