/* infm-prev-v1 · Local 1920 × 1080 example. No data requests, writes or animation loop. */
(function () {
  'use strict';
  if (window.YgInfmPrev) return;
  const panels = new WeakMap();
  const labels = {
    board: '정보판', info: '경기 기록', pp: '선수 기록', cap: '비서 자막',
    goal: 'GOAL', scorer: '득점자', mcard: '경기 카드', notice: '짧은 알림',
    subcard: '교체', pktrack: '승부차기', recap: '최근 경기'
  };
  const stats = {
    poss: ['점유율', '56%', '44%'], xg: ['xG', '1.26', '0.41'], shots: ['슈팅', 8, 3],
    sot: ['유효 슈팅', 4, 1], chances: ['기회', 3, 2], corners: ['코너킥', 3, 1],
    pass: ['패스', '89%', '81%'], fouls: ['파울', 4, 7]
  };
  const kinds = { inj: '부상', trf: '이적', rec: '경기·기록', con: '계약' };
  const defaultSet = ['muk', '', '#1a0a2a', '#4a2468', '#ffffff', '#cbb9dc', '#ff7aa6'];   // the purple set
  const lines = ['subcard', 'pktrack', 'notice', 'mcard'];   // line-v1: one thin line each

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
      .ifp-frame{width:100%;aspect-ratio:16/9;position:relative;overflow:hidden;isolation:isolate;background:#112336;container-type:inline-size;font:700 clamp(9px,1.65cqw,14px)/1.15 "Segoe UI",YgLatin,"Malgun Gothic","Noto Sans CJK KR",sans-serif;font-variant-numeric:tabular-nums}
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
      .ifp-box:is([data-ifp=info],[data-ifp=board],[data-ifp=cap]){border-left-color:var(--ip-ac)}
      .ifp-row .ifp-clock{flex:none;display:inline-block;padding:0 3px;background:var(--ip-ac);color:var(--ip-bg);border-radius:2px;font-weight:900}
      .ifp-row.ifp-stat{position:relative;border:0;padding-bottom:3px}
      .ifp-stat:after{content:"";position:absolute;bottom:0;left:3px;right:3px;height:2px;background:linear-gradient(to right,var(--ip-home) var(--share),var(--ip-away) var(--share));outline:1px solid #80808055;border-radius:2px}
      .ifp-box:is([data-ifp=cap],[data-ifp=board]):not(:hover) .ifp-controls{visibility:hidden}
      .ifp-caption{display:flex;align-items:center;justify-content:center;gap:4px;background:var(--ip-cap-bg);color:var(--ip-cap-text);padding:1px 3px;border-left:2px solid var(--ip-cap-ac);font-size:.95em}
      .ifp-caption i{color:var(--ip-cap-ac);font-style:normal;display:grid;place-items:center;width:1.8em;height:1.8em;border-radius:50%;border:1px solid currentColor}
      .ifp-caption b{display:block;color:var(--ip-cap-ac);font-size:.9em}
      .ifp-box[data-ifp=cap]{border-left:0}.ifp-box[data-ifp=cap] .ifp-caption{flex:auto}
      .ifp-row+.ifp-row{border-top:1px solid var(--ip-line)}
      .ifp-row b,.ifp-row strong{font-weight:850;color:var(--ip-ac)}
      .ifp-row span{color:var(--ip-dim)}
      .ifp-row em{font-style:normal;color:#0c231c;background:#6dd9a7;padding:0 2px;border-radius:2px}
      .ifp-row .ifp-tag{font-size:9px;color:var(--ip-ac);background:var(--ip-line);padding:1px 3px;border-radius:3px}
      .ifp-native,.ifp-score{display:flex;align-items:stretch;overflow:hidden;color:#111833;background:white;border-radius:1px}
      .ifp-native>*,.ifp-score>*{display:flex;justify-content:center;align-items:center;flex:auto;font-weight:850;white-space:nowrap}
      .ifp-native>:first-child{background:var(--ip-home);color:white;text-shadow:0 1px 2px #000}
      .ifp-native>:nth-child(3){color:white;background:var(--ip-away);text-shadow:0 1px 2px #000}
      .ifp-score{flex:1;color:inherit;background:none;border-radius:inherit}
      .ifp-score strong,.ifp-score span{color:var(--ip-ac)}
      .ifp-score strong{background:#0002}
      .ifp-box.ifp-go-live{border-left-color:var(--ip-ac);box-shadow:0 0 0 1px var(--ip-ac),0 4px 15px #04091299}
      .ifp-line,.ifp-sheet{display:flex;align-items:stretch;gap:5px;flex:auto;min-width:0;padding-right:5px}
      .ifp-line>*,.ifp-sheet>*{display:flex;align-items:center;white-space:nowrap;min-width:0}
      .ifp-low{border-top:1px solid color-mix(in srgb,var(--ip-dim) 35%,transparent);padding-left:.6em;flex:0 0 43%!important;font-size:.88em}
      .ifp-line b{flex:none;font-weight:850;color:var(--ip-text)}.ifp-line span{color:var(--ip-dim);overflow:hidden}
      .ifp-frame .ifp-tab{flex:none;justify-content:center;background:var(--ip-ac);color:var(--ip-bg);font-weight:900;padding:0 .9em 0 .6em;clip-path:polygon(0 0,100% 0,calc(100% - .5em) 100%,0 100%)}
      .ifp-line .ifp-tab:not(:first-child){padding:0 1em;margin:auto;clip-path:polygon(.5em 0,100% 0,calc(100% - .5em) 100%,0 100%)}
      .ifp-sheet{padding:0;gap:0;font-size:clamp(11px,2.7cqw,23px);font-weight:900}.ifp-sheet>span{flex:1;justify-content:center;color:var(--ip-text)}.ifp-sheet>span:last-child{opacity:.55}
      .ifp-sheet .ifp-tab{flex:0 0 48%;padding:0;clip-path:polygon(8% 0,100% 0,92% 100%,0 100%)}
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

  const score = '<b>BIR</b><strong>1–0</strong><b>QPR</b><span>61:26</span>';
  const row = (...items) => '<div class="ifp-row">' + items.join('') + '</div>';
  const tag = s => '<span class="ifp-tag">' + s + '</span>';
  const b = s => '<b>' + s + '</b>';
  const text = s => '<span>' + s + '</span>';
  const cell = s => '<div>' + s + '</div>';
  const bound = (v, a, z) => Math.min(Math.max(a, v), Math.max(a, z));
  const places = ['tc', 'tr', 'bl', 'bc'];
  function measures(id, p) {
    return ({
      pp: [372, (p.rows === 11 ? 11 : 16) * 23 + 51, 'tr'],
      board: [556, 58, 'tc'], info: [352, 180, 'tr'], cap: [262, 58, 'tc'],
      mcard: [470, 74, 'tr'], notice: [400, 74, 'tr'], goal: [860, 165, 'tc'],
      scorer: [470, 175, 'tl'], subcard: [440, 74, 'tr'],
      recap: [620, 270, 'tc'], pktrack: [470, 74, 'tc']
    })[id];
  }

  function example(id, p, height, width, ghost, playing, line, withCap) {
    const rows = Math.max(1, Math.floor((height - 2) / line));
    const short = width < 89;
    if (id === 'board' || id === 'cap') {
      const board = id === 'board', strip = board ? row('<b class="ifp-clock">61′</b>', text(short ? '흐름' : '경기 흐름'), cell(p.gsq ? '득점' : short ? '3–1' : '슈팅 3–1')) : '';
      return strip + (board && !withCap ? '' : '<div class="ifp-caption">' + (String(Y.coachAv && Y.coachAv('')).indexOf('co-ph') < 0 ? '' : '<i>비</i>') + '<div>' + b(board ? '비서' : '비서 · 61′') + (short ? '체력 확인' : '체력 확인해요') + '</div></div>');
    }
    if (id === 'info') {
      const list = ['xg', 'poss', 'shots', 'sot'];
      const n = Math.max(0, Math.floor((height - 2 - line) / (line + 3)));
      return row('<b class="ifp-clock">61′</b>', cell(short ? '기록' : '경기 기록')) +
        list.slice(0, n).map(k => {
          const [label,left,right] = stats[k], a = parseFloat(left), z = parseFloat(right);
          const share = Math.round(100 * a / (a + z));
          return '<div class="ifp-row ifp-stat" style="--share:' + share + '%">' + cell(left) +
            text(short && k === 'poss' ? '점유' : label) + cell(right) + '</div>';
        }).join('');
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
      goal: ['골 때만', '선수 I · 61′', '도움  선수 F'],
      scorer: ['골 직후', '선수 I  ·  9번', p.season === false ? '버밍엄' : '오늘 1골 · 슈팅 1회 · xG 0.17'],
      notice: ['알림 때'], subcard: ['교체 때'], mcard: ['시작 전'], pktrack: ['PK 때'], recap: ['시즌 결산']
    };
    if (!ghost && lines.includes(id)) {
      const roomy = width >= 118, field = s => '<strong class="ifp-tab">' + s + '</strong>', say = (low, ...bits) => '<div class="ifp-line">' + bits.join('') + '</div><div class="ifp-line ifp-low">' + low + '</div>';   // under-v1: the small second row
      if (id === 'pktrack') return say(text('넣으면 이겨요'), text('●●●'), field('3:2'), text('●○●'));
      if (id === 'subcard') return say(text(roomy ? '▲ 시즌 7.03 ▼ 체력 58%' : '시즌 7.03'), field('70′'), b(short ? '▲ L' : '▲ 선수 L'), roomy ? text('▼ 선수 J') : '');
      if (id === 'mcard') return say(text('이기면 2위') + (roomy ? text('지난번 1:1') : ''), field('상대'), b('8위'), roomy ? text('승승무승패') : '');
      return say(text({inj:'3경기 결장',trf:'24세 AMR',rec:'투입 뒤 슈팅 5:1',con:'이번 시즌 18경기'}[notice]), field(kinds[notice]), b('선수 B'), roomy ? text({inj:'2주 결장',trf:'임대 합류',rec:'투입 10분 7.1',con:'4개월 남음'}[notice]) : '');
    }
    if (id === 'recap') return row(b('최근 경기'), text('3승 1무 1패')) +
      [['승','2 : 1','번리','홈'],['무','1 : 1','코번트리','원정'],['승','3 : 0','왓퍼드','홈'],['패','0 : 2','셰필드 U','원정'],['승','2 : 0','QPR','홈']]
        .slice(0, rows - 1).map(m => row(b(m[0]), cell(m[1] + '  ' + m[2]), text(m[3]))).join('');
    const [when, ...details] = cards[id];
    if(id==='scorer' && !ghost && p.season!==false && rows>3 && width>138) details.push('팀 1위  Stansfield  22골');
    const name = short ? ({pktrack:'PK', notice:'알림', mcard:'경기',subcard:'교체'}[id] || labels[id]) : labels[id];
    const hint = short ? ({subcard:'교체 시', scorer:'직후', notice:'발생 시', goal:'골 때', mcard:'시작 전'}[id] || when) : when;
    if (ghost && width < 59) return row(tag(name));
    if (playing && id === 'goal') return '<div class="ifp-sheet"><span>1</span><strong class="ifp-tab">GOAL</strong><span>0</span></div>' +
      (rows > 1 ? row(cell(width < 180 ? '선수 I' : '선수 I 61′'), b('11호 골'), ...(width < 180 ? [] : [cell('선수 F'), text('5호 도움')])) : '');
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

  function caption(state, active) {
    const { cfg, selected: id, moved } = state;
    const p = cfg.pieces[id];
    const ui = cfg.ui || {};
    if (!active) return ['FM 안 그리기 꺼짐', '기본 점수판만 표시'];
    if (id && p && Object.hasOwn(labels, id)) {
      if (!p.on) return [labels[id], '꺼짐'];
      const modes = {
        board: (p.gsq ? '큰 순간만' : (p.rot || 8) + '초마다') + (p.gstrip !== false ? ' · 골과 퇴장 6초' : ''),
        pp: (p.rows === 11 ? '선발 11명' : '교체 포함 16명') + (p.sort === 'rat' ? ' · 평점순' : ' · 포지션순') + (p.cond ? ' · 체력 표시' : ''),
        notice: (p.kinds || []).filter(k => Object.hasOwn(kinds,k)).map(k => kinds[k]).join(' · '),
        cap: p.where === 'chat' ? '팬 채팅 안에만 표시' : p.where === 'solo' ? '아래 가운데 따로 표시' : cfg.pieces.board?.on ? '정보판 아래' : '가운데 위에 자막만 표시',
        goal: cfg.pieces.scorer?.on ? '우리 골 7초쯤 → 득점 카드' : '단독 ' + ([5,7,10].includes(p.hold) ? p.hold : 7) + '초',
        scorer: p.season === false ? '시즌 기록 숨김' : '시즌 골 · 도움 표시',
        subcard: p.theirs ? '양 팀 교체 표시' : '우리 팀 교체만 표시',
        recap: '시즌 결산 아래에 표시'
      };
      const anchor = id === 'cap' && p.where !== 'solo' ? p.where === 'chat' ? '' : 'board' : id;
      return [labels[id], (moved[anchor] ? '옮긴 자리 · 위치 예시   ' : '') + (modes[id] || '표시 예시')];
    }
    return ['경기 예시', 'FM 안' +
      (ui.fmmodal === false ? ' · 대화창에도 표시' : ' · 대화창에서 숨김')];
  }

  function paint(state) {
    const { cfg, panel, selected, moved, palette, theme } = state;
    const pcs = cfg.pieces || {}, ui = cfg.ui || {};
    const playing = state.until > Date.now(), active = cfg.on !== false && !state.txtOff;
    const on = id => active && pcs[id] && pcs[id].on;
    const frame = panel.querySelector('.ifp-frame');
    const W = frame.clientWidth, H = W * 9 / 16, s = W / 1920;
    if (!W) return;
    const thin = ui.thin !== false, tiny = W < 435;
    const pad = thin ? 2 : 12;
    const line = Math.ceil(bound(W * .0164, 9, 14) * 1.15 + 1);
    frame.className = 'ifp-frame' + (thin ? ' ifp-thin' : '') + (ui.hover !== false ? ' ifp-hover' : '');
    for (const [i, key] of ['bg','line','text','dim','ac'].entries()) {
      const value = palette[0] === 'muk' ? defaultSet[i + 2] : palette[i + 2];
      frame.style.setProperty('--ip-' + key, /^#[\da-f]{6}$/i.test(value) ? value : defaultSet[i + 2]);
    }
    const cap = theme.cap || palette;
    for (const [key,i] of [['bg',2],['line',3],['text',4],['dim',5],['ac',6]]) {
      frame.style.setProperty('--ip-cap-' + key, /^#[\da-f]{6}$/i.test(cap[i]) ? cap[i] : defaultSet[i]);
    }
    frame.style.setProperty('--ip-home', theme.home || '#d72443');
    frame.style.setProperty('--ip-away', theme.away || '#1959B8');
    const used = [];
    const rectStyle = r => 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;';
    const boxes = [];
    const summary = !playing && on(selected) && selected === 'recap';
    if (!summary) {
      const r = { x: 5, y: Math.max(5, 18*s), w: Math.min(W-10, Math.max(106, 420*s)), h: Math.max(16, 43*s), head: 0 };
      used.push(r);
      boxes.push('<div class="ifp-native' +
        '" style="' + rectStyle(r) + '">' + score + '</div>');
    }
    function add(id, temporary) {
      if (!on(id)) return;
      const attached = !['chat','solo'].includes(pcs.cap?.where);
      const withCap = id === 'board' && attached && on('cap');
      if (id === 'cap' && (pcs.cap.where === 'chat' || (attached && on('board')))) return;
      const strip = id === 'board' || id === 'cap';
      const top = id === 'board' || (id === 'cap' && attached);
      const movedHere = moved[top ? 'board' : id];
      const p = pcs[id], picked = (selected === id || (withCap && selected === 'cap')) && !playing;
      const ghost = temporary && !picked && !playing;
      let [dw,dh,place] = measures(id,p);
      if (withCap) dh += 48;
      const seeded = p.place === 'tc' && id === 'subcard';
      // R7 ignores legacy scorer.place. Match ReportPanel.InFmGoal's top-left default.
      if (id === 'scorer') place = ['tl','tc','tr','bl'].includes(p.place7) ? p.place7 : 'tl';
      else if (strip) place = top ? 'tc' : 'bc';
      else if (!seeded && places.includes(p.place)) place = p.place;
      const factor = (state.sizes[id] || 1) * (p.scale === 90 || p.scale === 115 ? p.scale / 100 : 1);
      const min = summary ? 104 : strip ? W < 360 ? 66 : 97 : W < 360 ? 62 : id === 'pp' ? 80 : id === 'info' ? 75 : ghost ? 74 : 77;
      const w = ghost && tiny ? (W < 360 ? 39 : 62) : Math.min(W - 10, Math.max(ghost ? Math.min(dw*s, W*.19) : dw*s, min) * factor);
      const minH = summary ? 6 * line + 2 : id === 'pp' ? 52 : id === 'info' ? line + (W < 435 ? 2 : 4) * (line + 3) + 2 : strip ? (id === 'cap' ? 0 : line) + (id === 'cap' || withCap ? line*2 : 0) + 4 : ghost ? 15 : lines.includes(id) ? line + 5 : 28;
      const h = ghost && tiny ? pad + 14 : Math.min(H - 10, Math.max(minH, ghost ? Math.min(dh*s, 21) : dh*s) * factor + (strip ? 0 : pad));
      const bottom = place === 'bl' || place === 'bc';
      const head = movedHere ? 14 : 0;
      const beside = place === 'tr' && id !== 'pp' && on('pp') && used.find(r => r.id === 'pp');
      const x = place === 'tl' ? 18*s : place === 'bl' ? 24*s : beside ? beside.x - w - 6 : place === 'tr' ? W - w - 20*s : top ? W*.465-w/2 : (W-w)/2;
      let y = bottom ? H - h - (id === 'pp' ? H/4 : (place === 'bl' ? 144 : 120)*s) : (id === 'pp' ? 190 : 106)*s;
      if (summary) y = (H-h)/2;
      else if (strip) y = top ? 6*s : H*.75-8*s-h;
      else if (id === 'scorer' && !bottom) y = 112*s;
      const inset = head + 5;
      const base = { id, x:bound(x,5,W-w-5), y:bound(y,inset,H-h-5), w,h,head };
      // Up to nine event labels can compete for the same space in a narrow preview.
      const mini = { ...base, w:40, h:pad+14 };
      const r = fit(base,used,W,H,inset) ||
        (ghost && (fit(mini,used,W,H,inset) || fit(mini,used,W,H,head+3) ||
          fit({...mini,w:35,h:pad+13},used,W,H,head+2))) ||
        fit(base,used,W,H,head+3) || base;
      used.push(r);
      const alpha = p.alpha === 1 ? 'be' : p.alpha === 3 ? 'fd' : 'eb';
      const colors = id === 'cap' ? '--ip-bg:var(--ip-cap-bg);--ip-line:var(--ip-cap-line);--ip-text:var(--ip-cap-text);--ip-dim:var(--ip-cap-dim);--ip-ac:var(--ip-cap-ac)' :
        '--ip-bg:' + frame.style.getPropertyValue('--ip-bg') + (id === 'info' || strip ? '' : alpha);
      const classes = ['ifp-box', r.w < 89 && 'ifp-small', r.w < 59 && 'ifp-mini',
        picked && 'ifp-picked', ghost && 'ifp-ghost', movedHere && 'ifp-moved',
        playing && temporary && 'ifp-go-live'].filter(Boolean).join(' ');
      boxes.push('<div class="' + classes + '" data-ifp="' + id + '" data-place="' + place +
        '" title="' + labels[id] + '" style="' + rectStyle(r) + colors + '">' +
        (movedHere ? '<span class="ifp-badge">옮긴 자리</span>' : '') +
        (strip ? '' : '<div class="ifp-grip"></div>') + '<div class="ifp-inside">' + example(id,p,r.h-(strip ? 0 : pad),r.w,ghost,playing,line,withCap) +
        '</div><span class="ifp-controls" aria-hidden="true">– + ×</span></div>');
    }

    const goal = playing && on('goal') && (!on('scorer') || state.until - Date.now() > 2500);
    if (!summary) {
      if (!goal) add('board');
      add('pp');
    }
    const events = ['goal','scorer','pktrack','subcard','notice','mcard'];
    if (summary) add(selected);
    else if (playing) {
      add(goal ? 'goal' : 'scorer', true);
      add('info'); if (!goal || pcs.cap?.where === 'solo') add('cap');
    } else {
      if (events.includes(selected)) add(selected,true);
      add('info'); add('cap');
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
    const [title, desc] = playing ? ['골 장면', on('goal') || on('scorer') ? '5초 미리보기' : '켜진 득점 카드가 없어요'] :
      caption(state,active);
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
      clearTimeout(state.timer); clearTimeout(state.handoff);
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
        state.until = Date.now() + 5000;
        state.timer = setTimeout(() => { stop(); if (panel.isConnected) paint(state); }, 5000);
        state.handoff = setTimeout(() => { if (panel.isConnected) paint(state); }, 2500);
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

  function draw(host, cfg, moved, palette = defaultSet, selected = '', sizes = {}, txtOff = false, theme = {}) {
    if (!host || !cfg || !cfg.pieces || host.closest('details:not([open])')) return;
    style();
    const state = panels.get(host) || create(host);
    Object.assign(state, {cfg, moved:moved || {}, palette, selected, sizes, txtOff, theme});
    host.classList.add('ifp-host');
    if (state.panel.parentNode !== host) host.appendChild(state.panel);
    layout(state);
  }
  window.YgInfmPrev = { draw };
})();
