/* infm-prev-v1 · Local 1920 × 1080 example. No data requests, writes or animation loop. */
(function () {
  'use strict';
  if (window.YgInfmPrev) return;
  const panels = new WeakMap();
  const labels = {
    bar: '점수 띠', info: '경기 기록', pp: '선수 기록', note: '이야기', cap: '비서 자막',
    coin: '코인·후원', goal: 'GOAL', scorer: '득점자', mcard: '경기 카드', notice: '짧은 알림', subcard: '교체',
    othergoal: '다른 경기 골', lineup: '선발', pktrack: '승부차기', flow: '흐름',
    ht: '하프타임', ft: '경기 끝', recap: '최근 경기', weblook: '웹 모양', month: '이달의 카드'
  };
  const skins = ['fm', 'band', 'slim', 'led', 'paper', 'stack', 'ribbon', 'split', 'wings'];
  const stats = {
    poss: ['점유율', '56%', '44%'], xg: ['xG', '1.26', '0.41'], shots: ['슈팅', 8, 3],
    sot: ['유효 슈팅', 4, 1], chances: ['기회', 3, 2], corners: ['코너킥', 3, 1],
    pass: ['패스', '89%', '81%'], fouls: ['파울', 4, 7]
  };
  const kinds = { inj: '부상', trf: '이적', rec: '기록', con: '계약' };
  const defaultSet = ['muk', '', '#0e1117', '#303641', '#f1f3f7', '#a7afbc', '#f2b134'];

  function style() {
    if (document.getElementById('yg-infm-preview')) return;
    const el = document.createElement('style');
    el.id = 'yg-infm-preview';
    el.textContent = `
      /* The wide settings card itself normally splits its children into three columns. */
      #st-infmset[open]{grid-column:1/-1!important;min-width:0}
      .ifp-host{display:grid;align-items:start;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}
      .ifp-host>.ifs-wrap{min-width:0}
      .ifp-host .ifs-list{grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
      .ifp-host .ifs-wrap>.st-opt{grid-template-columns:minmax(0,1fr)}
      .ifp-host .ifs-set{padding:5px 7px}
      .ifp-host .ifs-st{flex-wrap:wrap;gap:4px}
      .ifp-host .ifs-row>div,.ifp-host .ifs-row>small{min-width:0;max-width:100%;flex-wrap:wrap}
      .ifp-panel,.ifp-panel *{box-sizing:border-box}
      .ifp-panel{grid-row:1;min-width:0;border-radius:11px;overflow:hidden;border:1px solid #344050;background:#0e141d;color:#edf2fb;line-height:1.35;isolation:isolate}
      .ifp-head,.ifp-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px}
      .ifp-head{justify-content:space-between;background:linear-gradient(110deg,#182230,#101721)}
      .ifp-head button{display:flex;align-items:center;justify-content:center;gap:6px;line-height:1.4;font-weight:750;font-family:inherit;border:0;cursor:pointer;margin:0}
      .ifp-head .ifp-title{background:none;box-shadow:none;font-size:13px;padding:3px 0;color:inherit}
      .ifp-title:before{content:'';width:16px;height:11px;border:1px solid #f6ba49;border-radius:2px;background:radial-gradient(circle,transparent 2px,#f6ba49 2px 3px,transparent 3px),linear-gradient(90deg,transparent 47%,#f6ba49 47% 53%,transparent 53%)}
      .ifp-title:after{content:'▴';color:#97a6ba}
      .ifp-closed .ifp-title:after{content:'▾'}
      .ifp-head .ifp-play{background:#ffc552;color:#251900;border-radius:6px;font-size:12px;padding:6px 10px}
      .ifp-play:hover{background:#ffda8e}
      .ifp-head button:focus-visible{outline:2px solid #fff;outline-offset:2px}
      .ifp-closed .ifp-body,.ifp-closed .ifp-play{display:none}
      .ifp-wide>.ifp-panel{grid-column:2;position:sticky;top:8px}
      .ifp-host.ifp-wide{grid-template-columns:minmax(0,43fr) minmax(0,57fr)}
      .ifp-wide .ifp-title{pointer-events:none;cursor:default}
      .ifp-wide .ifp-title:after{display:none}
      .ifp-foot{font-size:11.5px;color:#bac7d6;gap:5px 10px}
      .ifp-foot b{color:#ffd070}
      .ifp-foot span{min-width:0;overflow-wrap:anywhere}
      .ifp-foot span:last-child{margin-left:auto;color:#9fb1c6}
      .ifp-frame{width:100%;aspect-ratio:16/9;position:relative;overflow:hidden;isolation:isolate;background:#112336;container-type:inline-size;font:700 clamp(9px,1.65cqw,14px)/1.15 "Segoe UI","Malgun Gothic","Noto Sans CJK KR",sans-serif;font-variant-numeric:tabular-nums}
      .ifp-frame *{margin:0;padding:0;text-transform:none;letter-spacing:0;font-size:inherit;line-height:inherit}
      .ifp-ground,.ifp-ground svg,.ifp-layer,.ifp-shade{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
      .ifp-ground{overflow:hidden;background:
        linear-gradient(#030913bb,transparent 13%,#101620 17%),
        repeating-linear-gradient(104deg,transparent 0 8%,#182638 8.2% 9.4%,transparent 9.6% 16%),
        radial-gradient(ellipse,#ced7de 13%,transparent 35%) 0 0/5px 6px,
        radial-gradient(ellipse,#ab703f 13%,transparent 38%) 0 1px/9px 7px,
        radial-gradient(ellipse,#346fe8 20%,transparent 51%) 1px 3px/6px 5px,#142e5d}
      .ifp-ground:before{content:'';position:absolute;inset:5% 0 auto;height:1.7%;background:repeating-linear-gradient(90deg,#204c91 0 9%,#93abc5 9% 14%,#0b1e3a 14% 21%);box-shadow:0 2px 4px #050b18}
      .ifp-boards{position:absolute;inset:15.5% 0 auto;height:3.6%;background:repeating-linear-gradient(90deg,#153b91 0 7%,#ced9e7 7% 14%,#183e92 14% 21%,#182433 21% 28%);border-block:1px solid #091623}
      .ifp-grass{position:absolute;inset:19% 0 0;background:radial-gradient(ellipse at 48% 25%,#9ebc3b33,transparent 77%),linear-gradient(#20562c,#346e32 32%,#20552f)}
      .ifp-grass:before{content:'';position:absolute;inset:0 -12%;transform-origin:center top;transform:perspective(75cqw) rotateX(32deg) scaleY(1.65);background:repeating-linear-gradient(90deg,#93cb5d19 0 5%,#10371919 5% 10%)}
      .ifp-grass:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(13deg,#fff1 0 .6px,transparent 1px 3px);opacity:.32}
      .ifp-shade{background:radial-gradient(ellipse at 50% 47%,transparent 34%,#030e1a57 98%),linear-gradient(transparent 80%,#04122263)}
      .ifp-man{position:absolute;width:1.12%;height:3.55%;transform:translate(-50%,-100%) rotate(-7deg);border-radius:35% 35% 10% 10%;background:linear-gradient(90deg,#0003,transparent 70%),linear-gradient(#377bff 0 50%,#f6fcff 50% 72%,transparent 72%),linear-gradient(90deg,#1b4bbf 29%,transparent 30% 67%,#1b4bbf 68%);filter:drop-shadow(1px 1px 1px #051b29aa)}
      .ifp-man.ifp-away{background:linear-gradient(90deg,#0002,transparent 73%),linear-gradient(#fff 0 50%,#161d32 50% 72%,transparent 72%),linear-gradient(90deg,white 29%,transparent 30% 67%,white 68%);transform:translate(-50%,-100%) rotate(8deg)}
      .ifp-man:before{content:'';position:absolute;left:19%;top:-29%;width:62%;aspect-ratio:1;background:#d79562;border-top:1px solid #211810;border-radius:50%}
      .ifp-man:after{content:'';position:absolute;left:-45%;top:96%;width:230%;height:18%;background:#10281280;border-radius:50%;transform:rotate(6deg)}
      .ifp-ball{position:absolute;left:57%;top:67%;width:1%;aspect-ratio:1;border-radius:50%;background:white;box-shadow:1px 1px 2px #132313}
      .ifp-box,.ifp-native{position:absolute;display:flex;align-items:stretch;white-space:nowrap;font-size:clamp(9px,1.64cqw,14px);border-radius:4px;box-shadow:0 2px 5px #02091366;pointer-events:auto}
      .ifp-box{flex-direction:column;background:var(--ip-bg);border:1px solid var(--ip-line);border-left:3px solid #468afa;color:var(--ip-text)}
      .ifp-box.ifp-web{border-radius:6px;border-left-color:#518fff;background-image:linear-gradient(115deg,#ffffff0d,transparent 65%)}
      .ifp-box.ifp-ghost{opacity:.77;border-radius:3px}
      .ifp-ghost .ifp-row b{color:var(--ip-text)}
      .ifp-native.ifp-picked{outline:2px solid #ffbf47;outline-offset:1px}
      .ifp-box:hover,.ifp-box.ifp-picked{z-index:3;opacity:1;outline:2px solid #ffd05e;outline-offset:1px;box-shadow:0 0 0 3px #121b27,0 4px 9px #0007}
      .ifp-box.ifp-moved{border:1px dashed #ffe285}
      .ifp-badge{position:absolute;left:0;bottom:calc(100% + 1px);background:#ffda81;color:#221805;border-radius:3px;padding:1px 3px;font-size:9px;z-index:2}
      .ifp-badge.ifp-in{bottom:auto;top:100%}
      .ifp-grip{height:12px;flex:none;background:linear-gradient(var(--ip-line),var(--ip-line)) center/70% 2px no-repeat}
      .ifp-thin .ifp-grip{height:2px;background-size:85% 1px}
      .ifp-controls{position:absolute;right:1px;top:0;z-index:2;background:var(--ip-bg);color:var(--ip-text);font-size:10px;line-height:11px;padding:0 2px;border-radius:2px}
      .ifp-hover .ifp-box:not(:hover) .ifp-controls{visibility:hidden}
      .ifp-thin:not(.ifp-hover) .ifp-controls,.ifp-thin .ifp-box:hover .ifp-controls{top:-5px;right:-1px;box-shadow:0 1px 2px #0005}
      .ifp-inside{min-height:0;display:flex;flex:auto;flex-direction:column;justify-content:space-evenly;overflow:hidden;border-radius:inherit}
      .ifp-row{display:flex;align-items:center;justify-content:space-between;gap:2px;padding:0 4px;min-width:0}
      .ifp-row>*{overflow:hidden;text-overflow:ellipsis;min-width:0}
      .ifp-small .ifp-row{gap:1px;padding:0 2px}
      .ifp-small .ifp-row .ifp-tag{padding:1px}
      .ifp-box.ifp-mini .ifp-row{justify-content:center}
      .ifp-row+.ifp-row{border-top:1px solid var(--ip-line)}
      .ifp-row b,.ifp-row strong{font-weight:850;color:var(--ip-ac)}
      .ifp-row span{color:var(--ip-dim)}
      .ifp-row em{font-style:normal;color:#0c231c;background:#6dd9a7;padding:0 2px;border-radius:2px}
      .ifp-row .ifp-tag{font-size:9px;color:var(--ip-ac);background:var(--ip-line);padding:1px 3px;border-radius:3px}
      .ifp-native,.ifp-score{display:flex;align-items:stretch;overflow:hidden;color:#111833;background:white;border-radius:1px}
      .ifp-native>*,.ifp-score>*{display:flex;justify-content:center;align-items:center;flex:auto;font-weight:850;white-space:nowrap}
      .ifp-native>:first-child{background:#003eac;color:white}
      .ifp-native>:nth-child(3){color:white;background:#090909}
      .ifp-score{flex:1;color:inherit;background:none;border-radius:inherit}
      .ifp-score strong,.ifp-score span{color:var(--ip-ac)}
      .ifp-score strong{background:#0002}
      .ifp-box.ifp-band{border-right:3px solid #8390a8}
      .ifp-box.ifp-slim{border-radius:30px;border:1px solid var(--ip-line)}
      .ifp-slim strong{background:var(--ip-ac);color:var(--ip-bg);border-radius:20px}
      .ifp-box.ifp-led{font-family:monospace;background:#0d0c09 radial-gradient(#ad650c55 15%,transparent 23%) 0 0/3px 3px;color:#ffe293;border:1px solid #be7410;border-radius:2px;--ip-ac:#ffb700}
      .ifp-box.ifp-paper{font-family:Georgia,serif;color:#211e16;background:#f5eddd;border:2px solid #211e16;border-radius:0;--ip-ac:#ad112b}
      .ifp-stack .ifp-score{display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;background:#152e53;color:#fff}
      .ifp-stack .ifp-score span{grid-column:1/-1;background:#091425}
      .ifp-box.ifp-ribbon{background:#10264d;border-color:#305e96;transform:skewX(-9deg);color:white;border-radius:1px;--ip-ac:#f8d371}
      .ifp-ribbon .ifp-score>*{transform:skewX(9deg)}
      .ifp-ribbon strong{color:#081b45;background:#ffe183}
      .ifp-box.ifp-split{background:#230c35;border-color:#341b4c;border-radius:0;color:#fff;--ip-ac:#6af9cc}
      .ifp-split strong{background:#66f5cd;color:#200932}
      .ifp-box.ifp-wings{background:#211632;color:#fff;border-width:1px;--ip-ac:#fff}
      .ifp-wings b:first-child{background:#1059ce}
      .ifp-wings b:last-of-type{background:#f3f6ff;color:#111a31}
      .ifp-box.ifp-go-live{border-left-color:var(--ip-ac);box-shadow:0 0 0 1px var(--ip-ac),0 4px 15px #04091299}
      .ifp-go-live .ifp-row strong{font-size:clamp(11px,2.7cqw,23px);font-style:italic}
      @media(max-width:440px){.ifp-head{padding:7px;gap:5px}.ifp-head .ifp-title,.ifp-head .ifp-play{font-size:11px}.ifp-foot{padding:6px 8px;font-size:10px}}
    `;
    document.head.appendChild(el);
  }

  function stadium() {
    const teams = [
      [[10,55],[23,36],[27,55],[22,75],[34,86],[41,38],[43,66],[52,81],[55,67],[63,43],[69,59]],
      [[90,55],[76,38],[73,52],[79,69],[70,81],[61,73],[59,57],[54,42],[49,60],[36,52],[33,71]]
    ];
    return `<div class="ifp-ground" aria-hidden="true"><div class="ifp-boards"></div><div class="ifp-grass"></div>
      <svg viewBox="0 0 1920 1080" fill="none" stroke="#ebf9ed" stroke-opacity=".69" stroke-width="3.6">
        <path d="M212 224H1708L1972 1038H-52Z M960 224V1038"/>
        <ellipse cx="960" cy="569" rx="151" ry="107"/><circle cx="960" cy="569" r="5" fill="#fff"/>
        <path d="M168 360H420L330 807H23 M142 440H231L165 698H58 M404 491Q511 562 371 644 M1752 360H1500L1590 807H1897 M1778 440H1689L1755 698H1862 M1516 491Q1409 562 1549 644"/>
        <path d="M117 486L69 475 20 633 68 642Z M1803 486L1851 475 1900 633 1852 642Z" fill="#eee" fill-opacity=".24" stroke-width="6"/>
        <path d="M304 561h7 M1609 561h7" stroke-width="9"/>
      </svg><div class="ifp-shade"></div>` +
      teams.map((team,i) => team.map(([x,y]) =>
        '<i class="ifp-man' + (i ? ' ifp-away' : '') + '" style="left:' + x + '%;top:' + y + '%"></i>').join('')).join('') +
      '<i class="ifp-ball"></i></div>';
  }

  const score = '<b>BIR</b><strong>1–0</strong><b>QPR</b><span>36:26</span>';
  const row = (...items) => '<div class="ifp-row">' + items.join('') + '</div>';
  const tag = s => '<span class="ifp-tag">' + s + '</span>';
  const b = s => '<b>' + s + '</b>';
  const text = s => '<span>' + s + '</span>';
  const cell = s => '<div>' + s + '</div>';
  const bound = (v, a, z) => Math.min(Math.max(a, v), Math.max(a, z));
  const places = ['tc', 'tr', 'bl', 'bc'];
  function measures(id, p) {
    return ({
      bar: [536, 48, 'tc'], pp: [372, (p.rows === 11 ? 11 : 16) * 23 + 51, 'tr'],
      info: [330, 210, 'tr'], note: [330, 160, 'tr'], cap: [330, 160, 'bc'],
      mcard: [330, 160, 'tr'], notice: [330, 160, 'tr'], goal: [540, 155, 'tc'],
      coin: [330,160,'tr'], scorer: [470, 175, 'tl'], subcard: [380, 140, 'tr'], othergoal: [460, 132, 'tc'],
      ht: [368, 338, 'tr'], ft: [650, 300, 'tc'], recap: [620, 300, 'tc'],
      lineup: [520, 332, 'tr'], pktrack: [516, 155, 'tc'], flow: [330, 160, 'tr']
    })[id];
  }

  function example(id, p, height, width, ghost, playing, line) {
    const rows = Math.max(1, Math.floor((height - 2) / line));
    const short = width < 89;
    if (id === 'bar') return '<div class="ifp-score">' + score + '</div>';
    if (id === 'info') {
      const list = (p.stats || ['poss','xg','shots']).filter(k => Object.hasOwn(stats, k));
      const n = Math.max(0, rows - 1);
      return row(b(short ? '기록' : '경기 기록'), text(p.table ? '1/2' : '1/1')) +
        list.slice(0, n).map(k => row(b(stats[k][1]), text(short && k === 'poss' ? '점유' : stats[k][0]), cell(stats[k][2]))).join('');
    }
    if (id === 'pp') {
      const squad = [['GK','A','6.8',98],['DF','B','7.1',86],['DF','C','6.9',91],['DF','D','7.3',84],
        ['DF','E','6.8',81],['MF','F','7.4',83],['MF','G','7.0',82],['MF','H','7.2',87],
        ['FW','I','7.8',88],['FW','J','7.1',85],['FW','K','6.7',78]];
      if (p.sort === 'rat') squad.sort((a,z) => z[2] - a[2]);
      return row(b('선수 기록'), text(p.rows === 11 ? '11' : '16')) +
        squad.slice(0, rows - 1).map(r => row(short ? '' : text(r[0]), cell((width < 107 ? '' : '선수 ') + r[1]),
          p.cond === false ? '' : text(r[3] + '%'), '<em>' + r[2] + '</em>')).join('');
    }
    const notice = (p.kinds || []).find(k => Object.hasOwn(kinds,k)) || 'rec';
    const cards = {
      ht: ['전반 종료', 'BIR  1–0  QPR', '슈팅  8–3', '점유율  56–44%'],
      ft: ['경기 종료', 'BIR  2–1  QPR', '오늘의 선수  ·  선수 I', '다음 경기  ·  LEE'],
      recap: ['시즌 결산', '버밍엄  2–1  QPR', '전반  1–0', '오늘의 선수  ·  선수 I'],
      goal: ['골 때만', '선수 I · 36′', '도움  선수 F'],
      coin: ['후원',p.chip === false ? '' : '🪙 1,573 코인',p.cards === false ? '' : '팬 후원  +30 코인'],
      scorer: ['골 직후', '선수 I  ·  9번', p.season === false ? '버밍엄' : '시즌 7골  3도움'],
      note: ['', '선수 A · 100경기', '버밍엄 소속 출전'],
      cap: ['', '왼쪽이 열렸어요', '측면을 노려봐요'],
      notice: ['알림 때', '선수 B · ' + kinds[notice], {inj:'발목 부상',trf:'영입 완료',rec:'리그 100경기',con:'계약 기간 2년'}[notice]],
      subcard: ['교체 때', '↑ 선수 L   ↓ 선수 J', p.theirs ? '양 팀' : '우리 팀'],
      mcard: ['시작 전', '버밍엄  v  QPR', '최근 5경기  3승 2무'],
      lineup: ['시작 전', '버밍엄  4-3-3', '●  ●  ●', '●  ●  ●', '●  ●  ●  ●', '●'],
      othergoal: ['득점 때', 'LEE  2–1  HUL', p.all ? '모든 경기' : '순위 경쟁 팀'],
      pktrack: ['PK 때', 'BIR   ● ● ●', 'QPR  ● ○ ●'],
      flow: ['15분마다', '15–30′  슈팅 4–1', '점유율 56%']
    };
    const [when, ...details] = cards[id];
    const name = short ? ({othergoal:'타 구장', pktrack:'PK', notice:'알림', mcard:'경기',subcard:'교체'}[id] || labels[id]) : labels[id];
    const hint = short ? ({flow:'15분', subcard:'교체 시', scorer:'직후', notice:'발생 시', othergoal:'골', goal:'골 때', mcard:'시작 전'}[id] || when) : when;
    if (ghost && width < 59) return row(tag(name));
    if (playing && id === 'goal') return row('<strong>GOAL</strong>', cell('1–0'), b('36′')) +
      (rows > 1 ? row(cell('선수 I'), text('도움  선수 F')) : '');
    return row(b(name), when && !playing ? tag(hint) : '') +
      (ghost ? '' : details.slice(0, rows - 1).map(v => row(cell(v))).join(''));
  }

  // Keep the selected card at its match anchor. Other moments share slots in FM;
  // move their translucent labels to the nearest free space in this overview.
  function fit(rect, used, W, H, inset) {
    const gap = W < 435 ? 2 : 5;
    const xs = [rect.x, gap, W - rect.w - gap], ys = [rect.y, inset, H - rect.h - gap];
    for (const r of used) {
      xs.push(r.x + r.w + gap, r.x - rect.w - gap);
      ys.push(r.y + r.h + gap + rect.head, r.y - rect.h - gap - r.head);
    }
    let best = Infinity, x = rect.x, y = rect.y;
    for (const left of xs) for (const top of ys) {
      if (left < gap || left + rect.w > W - gap + .01 || top < inset || top + rect.h > H - gap + .01) continue;
      const cost = 1.55 * Math.abs(left - rect.x) + Math.abs(top - rect.y);
      if (cost >= best || used.some(r => left < r.x + r.w + gap && left + rect.w + gap > r.x &&
        top - rect.head < r.y + r.h + gap && top + rect.h + gap > r.y - r.head)) continue;
      best = cost; x = left; y = top;
    }
    return best === Infinity ? null : { ...rect, x, y };
  }

  function caption(state, active, native) {
    const { cfg, selected: id, moved } = state;
    const p = cfg.pieces[id];
    const ui = cfg.ui || {};
    if (!active) return ['FM 안 그리기 꺼짐', '기본 점수판만 표시'];
    if (id && p && Object.hasOwn(labels, id)) {
      if (id === 'bar' && native) return [labels.bar, 'FM 기본 점수판'];
      if (!p.on) return [labels[id], '꺼짐'];
      const modes = {
        bar: {hide:'FM 점수판 숨김',cover:'FM 자리 사용',both:'두 점수판 표시'}[p.fmBoard] || 'FM 점수판 숨김',
        info: (p.stats || []).filter(k => Object.hasOwn(stats,k)).map(k => stats[k][0]).join(' · ') +
          (p.table ? ' / 순위표 ' + ([8,12,20].includes(p.rot) ? p.rot : 8) + '초' : ' / 순위표 꺼짐'),
        pp: (p.rows === 11 ? '선발 11명' : '교체 포함 16명') + (p.sort === 'rat' ? ' · 평점순' : ' · 포지션순') + (p.cond ? ' · 체력 표시' : ''),
        notice: (p.kinds || []).filter(k => Object.hasOwn(kinds,k)).map(k => kinds[k]).join(' · '),
        cap: p.mode === 'pin' ? '다음 말까지 고정' : '15초 뒤 닫힘',
        goal: '실제 표시 ' + ([5,7,10].includes(p.hold) ? p.hold : 7) + '초',
        scorer: p.season === false ? '시즌 기록 숨김' : '시즌 골 · 도움 표시',
        subcard: p.theirs ? '양 팀 교체 표시' : '우리 팀 교체만 표시',
        othergoal: p.all ? '모든 경기' : '순위 경쟁 팀만 표시',
        ht: '전반 종료 때 표시', ft: p.auto === 0 ? '수동 닫기' : (p.auto === 120 ? '2분' : '10분') + ' 뒤 닫힘',
        recap: '시즌 결산 아래에 표시', month: '월간 결산 때 표시', weblook: '웹 색과 테두리 적용'
      };
      return [labels[id], (moved[id] ? '옮긴 자리 · 위치 예시   ' : '') + (modes[id] || '표시 예시')];
    }
    return ['경기 예시', (cfg.webMode === 'infm' ? 'FM 안만' : '웹과 함께') +
      (ui.fmmodal === false ? ' · 대화창에도 표시' : ' · 대화창에서 숨김')];
  }

  function paint(state) {
    const { cfg, panel, selected, moved, palette } = state;
    const pcs = cfg.pieces || {}, ui = cfg.ui || {}, bar = pcs.bar || {};
    const playing = state.until > Date.now(), active = cfg.on !== false && !state.txtOff;
    const on = id => active && pcs[id] && pcs[id].on;
    const own = !!on('bar') && skins.indexOf(cfg.board) > 0;
    const frame = panel.querySelector('.ifp-frame');
    const W = frame.clientWidth, H = W * 9 / 16, s = W / 1920;
    if (!W) return;
    const thin = ui.thin !== false, tiny = W < 435;
    const pad = thin ? 2 : 12;
    const line = Math.ceil(bound(W * .0164, 9, 14) * 1.15 + 1);
    frame.className = 'ifp-frame' + (thin ? ' ifp-thin' : '') + (ui.hover !== false ? ' ifp-hover' : '');
    for (const [i, key] of ['bg','line','text','dim','ac'].entries()) {
      const value = palette[i + 2];
      frame.style.setProperty('--ip-' + key, /^#[\da-f]{6}$/i.test(value) ? value : defaultSet[i + 2]);
    }
    const used = [];
    const rectStyle = r => 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;';
    const boxes = [];
    const summary = !playing && on(selected) && ['ht','ft','recap'].includes(selected);
    if (!summary && (!own || bar.fmBoard === 'both')) {
      const r = { x: 5, y: Math.max(5, 18*s), w: Math.min(W-10, Math.max(106, 420*s)), h: Math.max(16, 43*s), head: 0 };
      used.push(r);
      boxes.push('<div class="ifp-native' + (!own && selected === 'bar' ? ' ifp-picked' : '') +
        '" style="' + rectStyle(r) + '">' + score + '</div>');
    }
    let barBottom = 0;
    function add(id, temporary) {
      if (!on(id) || (id === 'bar' && !own)) return;
      const p = pcs[id], picked = selected === id && !playing;
      const ghost = temporary && !picked && !playing;
      const isBar = id === 'bar', cover = isBar && bar.fmBoard === 'cover';
      let [dw,dh,place] = measures(id,p);
      // The editor seeds a dummy "tc" for pieces without a position control.
      const seeded = p.place === 'tc' && ['subcard','lineup','flow'].includes(id);
      // R7 ignores legacy scorer.place. Match ReportPanel.InFmGoal's top-left default.
      if (id === 'scorer') place = ['tl','tc','tr','bl'].includes(p.place7) ? p.place7 : 'tl';
      else if (!seeded && id !== 'ht' && places.includes(p.place)) place = p.place;
      if (place === 'tr' && on('pp') && (pcs.pp.place || 'tr') === 'tr' && ['info','bar','goal'].includes(id)) place = 'tc';
      if (isBar && cfg.board === 'slim') dw = 456;
      if (isBar && cfg.board === 'stack') dh = 86;
      const factor = (state.sizes[id] || 1) * (p.scale === 90 || p.scale === 115 ? p.scale / 100 : 1) * (isBar && thin ? 1.12 : 1);
      const min = summary ? 104 : isBar ? 111 : W < 360 ? 62 : id === 'pp' ? 80 : id === 'info' ? 75 : ghost ? 74 : 77;
      const w = ghost && tiny ? (W < 360 ? 39 : 62) : Math.min(W - 10, Math.max(ghost ? Math.min(dw*s, W*.19) : dw*s, min) * factor);
      const minH = summary ? 4 * line + 2 : isBar ? (cfg.board === 'stack' ? 27 : 15) : id === 'pp' ? 52 : id === 'info' ? (W < 360 ? 32 : 43) : ghost ? 15 : 28;
      const h = ghost && tiny ? pad + 14 : Math.min(H - 10, Math.max(minH, ghost ? Math.min(dh*s, 21) : dh*s) * factor + pad);
      const bottom = place === 'bl' || place === 'bc';
      const head = moved[id] && !cover ? 14 : 0;
      const beside = place === 'tr' && id !== 'pp' && !isBar && on('pp') && used.find(r => r.id === 'pp');
      const x = cover ? 5 : place === 'tl' ? 18*s : place === 'bl' ? 24*s : beside ? beside.x - w - 6 : place === 'tr' ? W - w - 20*s : (W-w)/2;
      let y = bottom ? H - h - (place === 'bl' ? 144 : 120)*s : (id === 'pp' ? 190 : 106)*s;
      if (summary) y = id === 'ht' ? 150*s : id === 'ft' ? H*.22 + 6*s : (H-h)/2;
      else if (cover) y = 18*s;
      else if (id === 'scorer' && !bottom) y = 78*s;
      else if (!isBar && place === 'tc' && barBottom) y = Math.max(150*s, barBottom + 6 + head);
      const inset = (place === 'tc' && !isBar && barBottom ? barBottom : 0) + head + 5;
      const base = { id, x:bound(x,5,W-w-5), y:bound(y,inset,H-h-5), w,h,head };
      // Up to nine event labels can compete for the same space in a narrow preview.
      const mini = { ...base, w:40, h:pad+14 };
      const r = fit(base,used,W,H,inset) ||
        (ghost && (fit(mini,used,W,H,inset) || fit(mini,used,W,H,head+3) ||
          fit({...mini,w:35,h:pad+13},used,W,H,head+2))) ||
        fit(base,used,W,H,head+3) || base;
      used.push(r);
      if (isBar && !bottom && !cover) barBottom = r.y + h;
      const alpha = p.alpha === 1 ? 'be' : p.alpha === 3 ? 'fd' : 'eb';
      const bg = frame.style.getPropertyValue('--ip-bg');
      const classes = ['ifp-box', r.w < 89 && 'ifp-small', r.w < 59 && 'ifp-mini', isBar && 'ifp-' + cfg.board, on('weblook') && 'ifp-web',
        picked && 'ifp-picked', ghost && 'ifp-ghost', moved[id] && 'ifp-moved',
        playing && temporary && 'ifp-go-live'].filter(Boolean).join(' ');
      boxes.push('<div class="' + classes + '" data-ifp="' + id + '" data-place="' + (cover ? 'cover' : place) +
        '" title="' + labels[id] + '" style="' + rectStyle(r) + '--ip-bg:' + bg + alpha + '">' +
        (moved[id] ? '<span class="ifp-badge' + (cover ? ' ifp-in' : '') + '">옮긴 자리</span>' : '') +
        '<div class="ifp-grip"></div><div class="ifp-inside">' + example(id,p,r.h-pad,r.w,ghost,playing,line) +
        '</div><span class="ifp-controls" aria-hidden="true">– ×</span></div>');
    }

    if (!summary) { add('bar'); add('pp'); }
    const events = ['goal','scorer','pktrack','othergoal','subcard','flow','lineup','notice','mcard','coin'];
    if (summary) add(selected);
    else if (playing) {
      add('goal',true); add('scorer',true); add('cap');
    } else {
      if (events.includes(selected)) add(selected,true);
      for (const id of ['info','cap','note']) add(id);
      for (const id of events) if (id !== selected) add(id,true);
    }
    frame.querySelector('.ifp-layer').innerHTML = boxes.join('');
    const play = panel.querySelector('.ifp-play');
    play.textContent = playing ? '■ 장면 끝내기' : '▶ 골 장면 보기';
    play.setAttribute('aria-pressed', String(playing));
    if (!active) {
      panel.querySelector('.ifp-foot').innerHTML = '<span style="color:#a4abb4;margin:0">지금 FM 안 그리기가 꺼져 있어요</span>';
      return;
    }
    const [title, desc] = playing ? ['골 장면', on('goal') || on('scorer') ? '3초 미리보기' : '켜진 득점 카드가 없어요'] :
      caption(state,active,!own);
    panel.querySelector('.ifp-foot').innerHTML = b(title) + text(desc) +
      (!tiny && !playing && !selected && active ? text('반투명은 순간 카드') : '');
  }

  function layout(state) {
    const {host, panel} = state;
    const box = host.closest('.st-box') || host;
    const wide = box.offsetWidth >= 980;
    host.classList.toggle('ifp-wide', wide);
    panel.classList.toggle('ifp-closed', !wide && state.collapsed);
    const title = panel.querySelector('.ifp-title');
    title.disabled = wide;
    title.setAttribute('aria-expanded', String(wide || !state.collapsed));
    state.hostWidth = host.clientWidth;
    if (wide || !state.collapsed) paint(state);
  }

  function create(host) {
    const panel = document.createElement('aside');
    panel.className = 'ifp-panel';
    panel.innerHTML = '<div class="ifp-head"><button type="button" class="ifp-title">경기 화면 미리보기</button>' +
      '<button type="button" class="ifp-play">▶ 골 장면 보기</button></div><div class="ifp-body">' +
      '<div class="ifp-frame">' + stadium() + '<div class="ifp-layer"></div></div>' +
      '<div class="ifp-foot" aria-live="polite"></div></div>';
    const state = {host, panel, until:0, timer:0, collapsed:false};
    const fold = host.closest('details');
    function stop() {
      clearTimeout(state.timer);
      state.until = 0;
    }
    if (fold) fold.addEventListener('toggle', () => { if (!fold.open) stop(); });
    panel.querySelector('.ifp-title').onclick = () => {
      state.collapsed = !state.collapsed;
      stop(); layout(state);
    };
    panel.querySelector('.ifp-play').onclick = () => {
      const wasPlaying = state.until > Date.now();
      stop();
      if (!wasPlaying) {
        state.until = Date.now() + 3000;
        state.timer = setTimeout(() => { stop(); if (panel.isConnected) paint(state); }, 3000);
      }
      paint(state);
    };
    const observer = new ResizeObserver(() => {
      if (panel.isConnected && host.clientWidth && host.clientWidth !== state.hostWidth && (!fold || fold.open)) layout(state);
    });
    observer.observe(host);
    panels.set(host, state);
    return state;
  }

  function draw(host, cfg, moved, palette = defaultSet, selected = '', sizes = {}, txtOff = false) {
    if (!host || !cfg || !cfg.pieces || host.closest('details:not([open])')) return;
    style();
    const state = panels.get(host) || create(host);
    Object.assign(state, {cfg, moved:moved || {}, palette, selected, sizes, txtOff});
    host.classList.add('ifp-host');
    if (state.panel.parentNode !== host) host.appendChild(state.panel);
    layout(state);
  }
  window.YgInfmPrev = { draw };
})();
