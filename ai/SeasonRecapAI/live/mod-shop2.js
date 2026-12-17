/* Y코인 상점 · loaded only by an explicit shop request. */
(function () {
  'use strict';
  const Y=window.YG, S=Y && Y.shop;
  if(!S || !S.__x || S.__x.ov || /[?&]overlay=1(?:&|$)/.test(location.search)) return;
  const X=S.__x, Z=S.__x3, B=X.bridge;

  const feature={}, slots=['ovfjc','ovpp','ovtop','ovgoal','cap','ovother'];
  const families=['bcast','sprint','folio','orbit'];
  const split=key=>[key.split('.')[0],key.slice(key.indexOf('.')+1)];
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('ko-KR')+' Y';
  const data=()=>Y.state && Y.state.data || {};
  const liveShop=()=>X.shop()||{};
  function price(key) {
    const [cat,id]=split(key), row=X.item(cat,id);
    const old=cat==='use' ? (Z.USE[id]||[])[0] : row && row[2]/X.CUR.per;
    return feature.price ? feature.price(key,old) : old||0;
  }


  // All amounts below the view boundary are integer ledger units.
  function ledgerDay(){
    var d = Y.state && Y.state.data || {};
    return String(d.gameDate || d.date || '');
  }
  function ledgerSeason(){
    var d = Y.state && Y.state.data || {};
    return String(d.season || ledgerDay().slice(0,4) || '?');
  }
  function ledgerStamp(s){
    var d = Y.state && Y.state.data || {};
    return [B.key(), d.career || '', d.club || '', ledgerDay(), ledgerSeason(), s.rev || 0, s.earned, s.spent];
  }
  function tx(mutator, apply){
    if (X.ov || !B.store(function(s){
      if (!s.ret4) return false;
      return mutator(s);
    })) return false;
    if (apply !== false) {
      try { X.apply(); } catch (e) { /* A saved purchase can be displayed on the next refresh. */ }
    }
    return true;
  }


  const art = (function () {
    // Local display models only. Never invoke a legacy preview, trial, wear or save path.
    const slots = ['ovfjc','ovpp','ovtop','ovgoal','cap','ovother'];
    const sets = {
      // Background, header, cell, divider, text, secondary, accent, assist, radius, canvas.
      base:   ['#161616','#1b1b1b','#222222','#383838','#ededed','#bdbdbd','#f2b134','#ededed',3,'#4b4131'],
      folio:  ['#f8fbff','#eff4fb','#e6eef7','#bdcddf','#111e33','#354963','#143f87','#006a65',4,'#45617b'],
      sprint: ['#101419','#171f27','#1e2831','#34404b','#f6f9fa','#c0cbd4','#deff48','#75ccff',2,'#374332'],
      orbit:  ['#1b162c','#271f3e','#31264b','#493a67','#faf8ff','#d8d0e7','#66f0cd','#c5a7ff',14,'#493a67'],
      bcast:  ['#0a0a0c','#111114','#18181d','#24242a','#f4f5f7','#c9ccd3','#f2b134','#9acdff',0,'#67363f']
    };
    const white='#f4f5f3', muted='#bac4cd', gold='#ffbc52', mint='#80d9ba', navy='#13191f', claret='#982842';
    const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('');
    const plate = (x,y,w,h,c,r=0,border='none',thick=1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${border}" stroke-width="${thick}"/>`;
    const dot = (x,y,r,c,line='none',w=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${line}" stroke-width="${w}"/>`;
    const path = (d,line,w=1,fill='none') => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
    const put = (html,x=0,y=0,s=1,a=0,cls='') => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s}) rotate(${a})">${html}</g>`;
    function label(x,y,str,size=16,c=white,weight=700,anchor='start',width=0) {
      const name = String(str ?? '');
      const length = Array.from(name).reduce((n,t)=>n+(/[^\x00-\xff]/.test(t)?1:/[Iil .1′]/.test(t)? .39 : .65), 0);
      const fit = width && length*size>width ? ` textLength="${width}" lengthAdjust="spacingAndGlyphs"` : '';
      return `<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="${anchor}" fill="${c}" font-size="${size}" font-weight="${weight}"${fit}>${esc(name)}</text>`;
    }
    const mid = (x,y,text,s,c,w,width) => label(x,y,text,s,c,w,'middle',width);
    const end = (x,y,text,s,c,w,width) => label(x,y,text,s,c,w,'end',width);

    function tint(id) {
      if (/night|nmatch|ice|winter|glass|tv|blue|sky|slate|chrome|light|sapph|radio|booth|storm|metal|diamond|wb|stamp|board|tabs?|navy|dial|matte/.test(id)) return '#a3d3ff';
      if (/gold|flame|phoenix|fire|stand|scarf|trophy|brass|ticket|extra|wood|cream|sunset|autumn/.test(id)) return gold;
      if (/grass|laurel|forest|chalk|emer|mint|term|lcd|pitch|laser|rain|aurora|stadium|neon/.test(id)) return mint;
      if (/pink|sakura|candy|heart|emblem|derby|kit|ref|ruby|smoke|spooky|wine|flash/.test(id)) return '#ffa6bc';
      if (/galaxy|space|myst|cosmic|prism|holo|royal|pulse|lav|vip|plasma|gem/.test(id)) return '#cbb1ff';
      return sets[id]?.[6] || '#e3e7eb';
    }
    function info(id,team) {
      const [bg,,cell,line,ink,dim,accent,,r] = sets[id] || sets.base;
      return plate(0,0,244,116,bg,r,line) + plate(0,0,4,116,claret,r/2)
        + label(17,21,'점유율',15,dim) + end(228,21,team,14,dim,750,135)
        + label(17,60,'57%',29,accent,900) + end(228,61,'43%',24,ink,750)
        + plate(17,87,211,9,line,1) + plate(17,87,120,9,accent,1)
        + (id==='bcast'?plate(0,0,244,3,accent):'');
    }

    function card(id,team,slot) {
      const [bg,head,cell,line,ink,dim,accent,assist,r]=sets[id]||sets.base;
      const folio=id==='folio', bcast=id==='bcast', orbit=id==='orbit';
      if (slot==='ovtop') return put(info(id,team),0,4,1.4);
      const names = {ovfjc:'71′   GOAL',ovpp:'선수 기록',ovgoal:'71′   득점',cap:'비서   71′',ovother:'타 구장 소식'};
      const panel=plate(0,0,342,171,bg,r,line)+plate(0,0,342,40,bcast?claret:head,r)
        + plate(0,31,342,9,bcast?claret:head) + plate(0,40,342,1,line)
        + (bcast?plate(0,0,342,3,accent):plate(0,0,6,171,claret,r/2))
        + label(21,20,names[slot],17,bcast?'#ffe09a':accent,900)
        + end(322,20,team,14,ink,750,178);
      if(slot==='ovpp') return panel + ['Swan','Kjærgaard','Hornby','Pointon'].map((name,i)=>
        plate(9,43+i*31,324,30,i%2?cell:bg,r/3)+label(23,58+i*31,name,17,ink)
        +end(264,58+i*31,['1골','1도움','패스 24','대기'][i],14,dim)
        +end(316,58+i*31,['8.1','7.8','7.6','–'][i],18,i?assist:accent,850)).join('');
      if(slot==='ovgoal') return panel + mid(171,87,'G O A L',43,accent,950)
        + mid(171,134,'Swan   2 – 1   원정',21,ink,800);
      if(slot==='cap') return panel + label(21,86,'Pointon을 준비시켜요.',25,ink,850)
        + label(21,134,'교체 권유',16,assist) + end(319,134,'MF  14',16,accent);
      if(slot==='ovother') return panel + label(18,82,'68′    득점',18,assist)
        + label(18,130,'요크',24,ink,850) + mid(171,129,'1 – 0',32,accent,950) + end(318,130,'스윈던',24,ink,850);
      const x=folio?21:105, n=folio?287:53;
      return panel + (orbit?dot(n,96,34,claret):plate(n-33,58,66,76,claret,r))
        +mid(n,96,'9',39,'#fff',950)+label(x,78,'Swan',35,ink,950)
        +plate(x,105,84,28,cell,r)+mid(x+42,119,'시즌 7골',15,accent,800)
        +label(21,151,'도움    Kjærgaard',14,assist);
    }

    function pitch(team,mini) {
      const us=[[60,235],[126,130],[164,216],[159,315],[177,385],[297,199],[379,260],[431,347],[489,174],[619,370],[657,218]];
      const away=[[373,71],[501,123],[557,199],[513,342],[639,366],[674,282],[684,344],[704,175],[724,86],[746,224],[620,132]];
      const lines='#c7d6ac55';
      let scene = plate(22,26,756,408,'none',0,lines,2)+dot(400,230,61,'none',lines,2)
        + path('M400 26V434M22 108H148V352H22M22 176H70V284H22M22 206H8V254H22M778 108H652V352H778M778 176H730V284H778M778 206H792V254H778M148 180Q193 230 148 280M652 180Q607 230 652 280',lines,2)
        + '<path d="M619 370L657 218" fill="none" stroke="#fee09a" opacity=".65" stroke-width="2" stroke-dasharray="5 6"/>'
        + put(us.map(([x,y])=>dot(x,y,8,claret,'#ffd465',1.6)).join('')+away.map(([x,y])=>dot(x,y,8,'#d6e1ee','#aebdca',1.5)).join(''),0,0,1,0,'s2a-pins')
        + dot(657,218,16,'none','#ffffff82',2)+dot(669,207,4,white);
      if(!mini) scene += plate(19,19,196,37,'#0b151bdf',6)+plate(32,30,4,15,gold,1)
        +label(47,37,team,17,white,800,'start',152)
        +mid(657,251,'Swan',16,white,900)+mid(619,396,'Kjærgaard',15,white,800);
      return scene;
    }
    function shirt(num) {
      return path('M-13 -46L-26 -42L-48 -23L-35 -3L-25 -10L-26 49H26L25 -10L35 -3L48 -23L26 -42L13 -46Q0 -38 -13 -46Z','#77223d',1,'#91283e')
        +path('M-48 -23L-41 -29V-12ZM-28 -40L-18 -45V-20H-28ZM-5 -39H5V-20H-5ZM18 -45L28 -40V-20H18ZM41 -29L48 -23L41 -12ZM-25 33H-17V49H-25ZM-5 33H5V49H-5ZM17 33H25V49H17Z','none',0,'#e7b344')
        +path('M-13 -46Q0 -25 13 -46','#e7b344',3,'#391a26')+mid(0,8,num,39,'#fff4d5',950);
    }
    function album(id,team,season) {
      const covers = {index:['#19262d','#77898f','#e9e5d6'],cream:['#eee0b9','#ab8b68','#fff7dd'],leather:['#54382a','#b88e57','#e7d2a5'],carbon:['#1e2125','#5e6670','#e1e6ed'],gold:['#302410','#eacc76','#f6deb3']};
      const [bg,rim,cardBg]=covers[id]||['#2b3442','#606d82','#eff2f4'];
      const dark=id==='cream', ink=dark?'#251b10':white, stamp=dark?'#6d4323':gold;
      const year = String(season||'2027/28').replace(/^20(\d\d)[\s/~-]+(?:20)?(\d\d).*$/,'$1 / $2');
      const tabs = id==='index'?['FW','MF','DF','GK'].map((pos,i)=>
        plate(679,49+i*72,42,65,[gold,'#526579','#43655c','#756759'][i],6)
        +mid(704,81+i*72,pos,14,i?white:'#221407',900)).join(''):'';
      const cards=['Swan','Hornby','Matsuda'].map((name,i)=>put(
        plate(0,0,184,214,cardBg,5,'#fff9')+plate(7,7,170,141,'#441f2e')
        + path('M7 7H177L7 148Z','none',0,'#752639')
        + repeat(10,j=>plate(8+j*18,7,1,141,'#ffffff0d'))+repeat(8,j=>plate(7,10+j*18,170,1,'#ffffff0d'))
        +dot(92,87,72,'none','#ffffff26',1.4)+put(shirt([9,18,11][i]),92,77,1.12)
        +label(13,179,name,20,'#211e1a',900)+end(169,179,['8.1','7.6','7.3'][i],20,'#00634e',900),67+i*198,124)).join('');
      return tabs+plate(12,29,676,350,bg,9,rim,2)+plate(20,37,660,334,'none',6,rim)
        +plate(45,40,1,331,rim)+plate(67,103,580,1,rim)+repeat(11,i=>plate(4,49+i*30,25,6,'#c5ccca',3,'#fff9'))
        + label(67,71,team,25,ink,900,'start',406) + end(649,71,year,21,stamp,800,152)
        + cards + label(67,355,team.toUpperCase()+'    /    '+(season||'2027/28'),12,dark?'#453320':muted,650,'start',410)
        +end(649,355,'01    /    04',13,ink);
    }

    // Borrow existing local sample selectors without creating the live window or calling shSample.
    function legacy(cls,content,x,y,w,h,scale=1) {
      return put(`<foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="s2a-static ${cls}">${content}</div></foreignObject>`,x,y,scale);
    }
    function nativeBand(cat,id,team) {
      if(cat==='bg') return legacy(`sh-bg ysk-bg-${id}`,'<i></i>',0,0,342,171)
        +plate(70,56,202,60,'#0a1019df',5)+mid(171,72,team,14,white,700,192)+mid(171,99,'2 – 1    71′',22,white,900);
      if(cat==='goal') return legacy(`sh-goal ysk-goal-${id}`,'<b>GOAL</b>',17,20,154,47,2)
        +mid(171,140,'71′   Swan    2 – 1',20,white,900);
      return legacy(`sh-cap sk-${id}`,'<i></i><span><b>비서　71′</b><em>Pointon을 준비시켜요.</em></span>',0,32,171,54,2);
    }

    function chat(cat,id,name) {
      const scarf=cat==='ovchat'&&id==='scarf', side=id==='sidelight', glass=id==='glass';
      const accent=side?'#ffbd65':tint(id), glow=cat==='ovchat'&&!scarf;
      let body=plate(0,0,342,171,glass?'#25323fcf':'#17181bf2',glass?16:8,glass?'#b4ccdd':'#ffffff44',1.5)
        + (scarf?repeat(12,n=>plate(5+n*28,0,28,9,n%2?gold:claret)):glow?plate(0,4,side?6:4,163,accent,2):'');
      const title={ovbadge:'내 순위',ovpred:'승부 예측',ovng:'다음 골',emote:'응원 문구'};
      body+=label(22,34,title[cat]||'팬 채팅',21,white,850)+plate(22,57,298,1,'#ffffff31');
      if(cat==='ovpred'||cat==='ovng') return body + mid(171,91,cat==='ovpred'?'오늘 경기의 결과는?':'어느 팀이 넣을까요?',20,accent,800)
        + mid(171,133,cat==='ovpred'?'홈 승     ·     무승부     ·     원정 승':'홈     /     원정',18,white);
      if(cat==='ovbadge') return body + label(22,84,'1     서포터',18)+end(319,84,'41',20)
        +plate(17,109,307,44,accent+'22',5) + label(22,131,'2     감독님',19,accent)+end(319,131,'38',20,accent);
      if(cat==='emote'){
        const list=X.item(cat,id)?.[3];
        const words=Array.isArray(list)?list:[name];
        return body+words.map((word,i)=>label(22,62+(i+.5)*100/words.length,word,Math.min(20,83/words.length),i?white:gold,720,'start',284)).join('');
      }
      const me = cat==='ovnick'||cat==='title';
      return body +label(22,85,'서포터',19,gold,800)+label(101,85,'스완, 한 골 더!',20)
        +label(22,132,me?(cat==='title'?name:'감독님'):'홈 팬',18,me?accent:mint,800,'start',me?133:72)
        +label(me?173:101,132,'패스 좋았다',20);
    }
    function caption(id) {
      const hand=id==='hand', rule=id==='rule';
      if(hand||rule) {
        return plate(0,0,342,171,rule?'#fff4da':'#fbe9bb',5,'#fff5cd')
          +repeat(7,i=>plate(0,20+24*i,342,1,'#91794a44'))+plate(33,0,1,171,'#b7443c88')
          +(hand?plate(107,-10,124,21,'#c5ac85af')+path('M55 119Q147 110 294 118','#a83924',2):'')
          +label(54,50,'비서    71′',20,'#87512b',800)
          +label(54,98,'Pointon을 준비시켜요.',24,'#43291a',750,'start',264);
      }
      if(/^(mint|pink|lav|sky|paper|sticky|chalk|glass|wood|carbon|marble|team|team2|pixel|retro|lcd|crt|term|ticker|card|pitch|var|sakura|summer|autumn|winter|spooky|xmas|boxing|ruby|sapph|emer|fire|ice|galaxy|rainbow|diamond)$/.test(id)) return nativeBand('cap',id);
      const bg=id==='comic'?'#ffffff':id==='chat'?'#20343a':navy;
      const ink=id==='comic'?navy:white, accent=id==='comic'?'#683124':tint(id);
      return plate(0,20,342,130,bg,id==='cast'?0:15,accent,2)
        +label(19,52,'비서    71′',20,accent,800)+label(19,103,'Pointon을 준비시켜요.',25,ink,750);
    }
    function caseCard(id) {
      const frame={wood:'#b17e50',slab:'#768795',toploader:'#b7d2e4',onyx:'#07080a'}[id]||'#29313f';
      return put(plate(0,0,147,168,frame,7,id==='onyx'?gold:'#ffffff63',2)
        +plate(9,9,129,150,'#251d1c',4,'#f6e4bf',4)+plate(10,124,127,33,'#f3e5c8')
        +mid(74,141,'SWAN',19,'#462d18',900)+put(shirt(9),74,67,1.05),90,6,1,-4);
    }
    function sound(id,name) {
      return plate(0,0,342,171,navy,10,'#ffffff22')+label(20,32,'골 소리',18,muted,800)+end(323,32,name,19,white,800,221)
        +repeat(51,i=>{
          const beat=id==='tap'?Math.max(0,1-Math.min(Math.abs(i-13),Math.abs(i-36))/9):Math.abs(Math.sin((i+1)*.08*id.length));
          const h=4+beat*(29+55*Math.abs(Math.sin(i*21)));
          return plate(19+6*i,102-h/2,3,h,i<31?gold:mint,2);
        });
    }
    function score(id,team) {
      const tower = plate(-33,-15,66,28,'#d7e6f656',2)+repeat(3,n=>path(`M-7 ${13+n*36}l14 36h-14l14 -36Z`,'#dcf0ff77',2))
        +repeat(21,n=>dot(-27+(n%7)*9,-10+Math.floor(n/7)*9,3,'#f7ffff'));
      if(id==='nmatch') return put(tower,33,30,.99,-15)+ put(tower,308,30,.99,15)
        +repeat(80,n=>dot(n*17%342,121+n*7%49,1+n%2*.3,n%3?'#ffd5847f':'#dcf0ff88'))
        +plate(20,68,302,54,'#161c29',4,'#d6e7f677',2)+plate(20,68,96,54,claret,3)+plate(226,68,96,54,'#223963',3)
        +mid(68,95,team.slice(0,3).toUpperCase(),21)+mid(171,95,'2 – 1',30,white,900)+mid(274,95,'원정',20)
        +plate(136,121,70,25,'#101720',3)+mid(171,133,'71′',16,white,800);
      return put(`<foreignObject width="170" height="72"><div xmlns="http://www.w3.org/1999/xhtml" class="s2a-score"><span class="sh-sbst k-${id}"><i class="t h">${esc(team.slice(0,3).toUpperCase())}</i><b class="d h">2</b><em></em><b class="d a">1</b><i class="t a">원정</i><u></u></span></div></foreignObject>`,1,4,2)
        +mid(171,150,'71′',18,white,900);
    }
    function news(id,team) {
      const bg=id==='pink'?'#ffd2d6':id==='eve'?'#e0e4ed':'#f6f2e5', ink='#2d2724';
      const x=id==='margin'?50:16;
      return plate(0,0,342,171,bg,3)+(id==='margin'?put(label(0,0,'08   /   27',16,ink,850),21,35,1,90)+plate(35,10,1,151,ink):'')
        +label(x,33,'오늘의 경기',22,ink,950)+end(325,33,'스포츠',16,ink)+plate(x,56,326-x,4,ink)
        +label(x,89,team+'   2 – 1 역전승',24,claret,950,'start',325-x)
        +repeat(5,i=>plate(x,118+i*8,282-i*17,3,'#4337297a',1));
    }

    function panel(cat,id,team,name,kind) {
      const accent=tint(id), light=/note|memo|paper|prog|file|kraft|marble|poster|slip/.test(id);
      const ink=light?'#25211d':white, bg=light?'#efeadc':navy, hi=light?'#892145':accent;
      const head = (title,tag=name)=>plate(0,0,342,171,bg,9,hi,1)
        +label(17,26,title,18,hi,850,'start',151)+end(325,26,tag,15,ink,750,147)
        +plate(16,48,310,1,hi+'75');
      const stack=lines=>lines.map((str,i)=>label(17,71+i*34,str,17,ink,720,'start',306)).join('');
      if(cat==='bg'||cat==='goal') return nativeBand(cat,id,team);
      if(cat==='voice') {
        const lines={
          caster:['자, 전반 끝났습니다!','점유율 57%, 경기를 쥐고 있어요.','이대로 밀어붙이면 됩니다.'],
          busan:['감독님, 전반 괜찮았다 아이가.','점유율 57%라예.','쫌만 더 밀어보이소.'],
          butler:['전반은 잘 마무리되었습니다.','점유율은 57%입니다.','후반 준비를 도와드리겠습니다.'],
          idol:['감독님 전반 너무 잘했어요!','점유율이 무려 57%예요.','팬들 반응 대박이에요!'],
          cold:['전반 종료. 점유율 57%.','전반 xG 1.16 대 0.60.','경기 내용은 우리 쪽이 앞섭니다.'],
          sage:['공은 둥글고 흐름은 돌아온다.','전반에 공을 쥔 시간은 57%.','서두르지 마라, 후반은 우리 것이다.']
        };
        return head('전반 종료')+stack(lines[id]||['전반이 끝났어요.','우리 팀 점유율은 57%예요.','후반을 준비해요.']);
      }
      if(cat==='frame') return head('비서 사진')+dot(75,107,45,'#37455c',accent,id==='base'?1:6)
        +dot(75,93,16,'#d6dae0')+path('M47 132Q75 83 103 132Q75 156 47 132','none',0,'#d6dae0')+label(152,105,'전반이 끝났어요.',19,ink);
      if(cat==='ovfjc'&&id==='margin') return plate(0,0,342,171,'#efeee8',3)
        +plate(0,0,68,171,claret,3)+mid(34,85,'71′',26,white,950)
        +label(89,37,team,17,'#3a4247',800,'start',237)+label(89,81,'Swan',34,'#131e26',950)
        +label(89,132,'시즌 7골   ·   도움 Kjærgaard',15,'#47423f');
      if(cat==='ovfjc') return plate(0,0,342,171,navy,8,accent,6)+plate(13,15,316,38,accent,2)
        +label(26,34,'71′  GOAL',18,navy,900)+end(313,34,name,16,navy,800,143)
        +label(26,90,'Swan',31,white,950)+end(314,90,'9',32,accent,900)+label(26,137,'시즌 7골   ·   도움 Kjærgaard',17);
      if(cat==='ovtop') return head('점유율')+label(18,91,'57%',30,hi,900)+end(322,91,'43%',26,ink)
        +plate(18,128,305,13,hi+'66',2)+plate(18,128,174,13,hi,2);
      if(cat==='ovcard') return head('경고 · 퇴장')+plate(19,67,22,31,'#edc53b',3)+plate(19,116,22,31,'#c73d44',3)
        +label(61,83,'38′    경고    18    Hornby',19,ink)+label(61,132,'81′    퇴장    11    원정',19,ink);
      if(cat==='ovsub') return head('71′   교체')+label(22,86,'IN       14    Pointon',22,mint)+label(22,131,'OUT   18    Hornby',22,'#ffaf99');
      if(cat==='ovrank'||cat==='mclt'||cat==='ltb') return head('실시간 순위')+stack(['5      스윈던    ·    34','6      '+team+'    ·    33    ▲2','7      요크    ·    32']);
      if(cat==='flow'||cat==='xgs'||cat==='flg') {
        const xg=cat==='xgs';
        return head(xg?'누적 xG':'경기 흐름')+repeat(4,i=>plate(16,65+24*i,310,1,'#ffffff27'))
          +`<g class="sh-flow ysk-${cat}-${id}">`
          +path(xg?'M16 138H83V113H190V95H248V72H325':'M16 121Q51 54 106 92T200 101T251 77T325 92',hi,4).replace('<path ','<path class="ln us" ')
          +path(xg?'M16 138H94V121H239V103H325':'M16 125Q75 108 121 126T212 119T325 116','#f6a4ab',3).replace('<path ','<path class="ln them" ')+'</g>'
          +(xg?'':[[106,92],[251,77]].map(([x,y])=>id==='stitch'?plate(x-1,y,2,25,white)+dot(x,y,7,navy,white,3)
            :mid(x,y,({flag:'⚑',fire:'🔥',star:'★',ball:'⚽'}[id]||'●'),21,white)).join(''))
          +label(16,151,'0′',12,ink)+mid(171,151,'45′',12,ink)+end(325,151,'90′',12,ink);
      }
      if(cat==='mcst') return head('경기 기록')+['점유율','슈팅','패스'].map((s,i)=>
        label(18,72+i*34,s,16,ink)+plate(88,68+i*34,235,9,'#fa9673',2)
        +plate(88,68+i*34,[134,104,156][i],9,hi,2)).join('');
      if(/^(mxp|mxf|rt|crown)$/.test(cat)) {
        const line=cat==='mxp'?accent:'#d5e5dc55';
        return plate(0,0,342,171,id==='poster'?'#41232e':'#123128',6,line)+plate(171,0,1,171,line)+dot(171,85,34,'none',line)
          +[[22,84],[89,22],[89,64],[89,107],[89,149],[183,42],[183,128],[239,85],[300,27],[300,85],[300,143]].map(([x,y],i)=>{
            const top=i===9;
            if(cat==='rt'){
              const rating=[7.7,6.2,5.8,7.4,7.1,7.2,7.8,6.8,7.3,8.1,7.6][i];
              const tone=rating>=8?'hi':rating>=7?'mid':rating>=6?'lo':'bad';
              return legacy('sh-rts ysk-rt-'+id,'<b class="'+tone+'">'+rating+'</b>',x-20,y-15,32,24,1.25);
            }
            if(top&&cat==='crown'&&id!=='base') return legacy('sh-crs ysk-crown-'+id,'<b>8.1</b>',x-38,y-40,76,80);
            return dot(x,y,18,top?'#e3ab4d':navy,cat==='mxf'?accent:line,2)
              +mid(x,y,[7.7,6.2,5.8,7.4,7.1,7.2,7.8,6.8,7.3,8.1,7.6][i],14,top?'#18120e':white,900);
          }).join('');
      }
      if(cat==='mcsea'||cat==='scb'||cat==='cback') return head(kind)+stack(['9     Swan              7골     3도움','18   Hornby          4골     4도움','11   Matsuda        3골     1도움']);
      if(cat==='dbg') return [9,18,11].map((n,i)=>put(plate(-49,-68,98,136,navy,5,accent,3)+shirt(n),65+i*106,85,.93)).join('');
      if(cat==='cpack') return plate(99,3,144,166,bg,4,hi,2)+repeat(3,i=>plate(104,10+7*i,134,2,hi))
        +mid(171,64,'시즌 카드',18,ink,900)+mid(171,104,team,16,hi,750,120)+plate(104,154,134,4,hi);
      if(cat==='jar') return head('시즌 보너스')+plate(24,79,65,70,accent+'22',14,hi,3)+plate(31,68,51,12,hi,2)
        +dot(57,122,15,gold)+mid(57,122,'Y',19,navy,900)+label(117,108,'시즌 종료 시 지급',21,ink);
      if(cat==='troom'||cat==='cer'||cat==='engr') return head('우승 기록')+plate(19,147,305,5,hi,2)
        +path('M144 64H198Q195 104 180 110L179 127H191V140H151V127H163L162 110Q147 104 144 64Z',gold,2,'#c59030')
        +path('M144 72H126Q125 99 156 100M198 72H216Q217 99 186 100',gold,5);
      const events={
        mcsay:['비서','Swan이 오늘 정말 좋아요. 평점 8.1'],mcsub:['교체 제안','Hornby  61%  →  Pointon'],q15:['15분 요약','60′ – 75′     슈팅 3    유효 2'],
        mctl:['71′   득점','Swan   ·   도움 Kjærgaard'],tl:['71′   득점','⚽   득점     🟨   경고     🟥   퇴장'],mcft:['경기 종료','2 – 1 승      승점 +3'],htb:['전반 종료','1 – 1      점유율 57%'],
        ovko:['킥오프',team+'    VS    원정'],bmi:['빅매치',team+'    VS    원정'],opn:['시즌 첫 일정',team+'    VS    원정'],nxc:['08. 27     경기 날',team+'    VS    원정'],
        ovwh:['경기 종료',team+'   2 – 1   원정'],ovft:['경기 종료',team+'   2 – 1   원정'],ntag:['시즌 7호','71′    Swan    2 – 1'],gpack:['비서   71′','골이에요! 드디어 앞서갑니다!'],
        goal:['G O A L','71′    Swan    2 – 1'],ovgoal:['G O A L','71′    Swan    2 – 1'],big:[team,name],use:['다음 경기',name],nplate:['감독님',team]
      };
      const [title,desc] = events[cat]||[team,kind];
      return head(title,name)+mid(171,107,desc,23,ink,900,300)+plate(136,142,70,3,hi,2);
    }

    function build(item,type='tile',slot=0,v={}) {
      const source = item || {cat:v.selected?.cat,id:'base',name:'기본'};
      const team = String(source.team || v.team || Y.state?.data?.club || 'Bradford City');
      const season = String(source.season || v.season || '2027/28');
      const stage = type==='scene'||type==='mini', small=type==='mini';
      const cat = source.cat || 'ovset';
      const id = /^[a-zA-Z0-9_-]+$/.test(source.id) ? source.id : 'base';
      const single=cat==='ovset'&&!sets[id], set=cat==='ovset'&&!single;
      const override = s=>(v.overrides||[]).find(x=>x.cat===s);
      const part = set?(slots[slot]||'ovfjc'):cat;
      const keep = stage&&set&&override(part);
      const look = keep?.id || id;
      const current = keep || source;
      const color=sets[look]?.[9] || tint(look)+'49';
      const showPitch=stage&&(set||/^(ovfjc|ovpp|ovtop|ovgoal|ovother|ovrank|ovko|ovcard|ovsub|ovft|ovwh)$/.test(cat)||(cat==='cap'&&sets[id]&&id!=='base'));
      let cls=showPitch?'pitch':cat==='album'?'book':cat==='ovchat'&&id==='scarf'?'scarf':cat==='sbst'&&id==='nmatch'?'lights':cat==='ccase'&&id==='wood'?'wood':cat==='cap'&&id==='hand'?'note':'grid';
      const jpeg=(single||cat==='dth'||cat==='ltb')&&Y.shopImg?.[cat]?.[id];
      let sample='';
      if(typeof jpeg==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(jpeg)){
        sample=`<image href="${esc(jpeg)}" width="342" height="171" preserveAspectRatio="xMidYMid meet"/>`;
      } else if(slots.includes(part)&&sets[look]) sample=card(look,team,part);
      else if(/^(ovchat|ovbadge|ovnick|ovpred|ovng|emote|title)$/.test(part)) sample=chat(part,look,current.name);
      else if(part==='album') sample=put(album(id,team,season),17,0,.42);
      else if(part==='cap') sample=caption(look);
      else if(part==='ccase') sample=caseCard(id);
      else if(part==='sbst') sample=score(id,team);
      else if(part==='horn') sample=sound(id,current.name);
      else if(part==='paper') sample=news(id,team);
      else sample=panel(part,look,team,current.name||'기본',current.kind||'경기 기록');
      const front=(x,y,s,angle=0)=>put(sample,x,y,s,angle,'s2a-face');
      let width=380, height=180, html='';
      if(type==='hero'){
        cls='hero'; width=840; height=320;
        const back=plate(0,0,302,365,'#152a41',7,'#8aaec4')+label(19,52,'MATCHDAY',24,'#c4d8ed',900)+end(276,52,season,14,muted)
          +repeat(16,i=>plate(20,74+16*i,262,1,'#92acc682'));
        html=put(back,521,-20,1,9,'s2a-face')+front(401,84,1.05,-6)
          +(set?put(info(id,team),620,192,.81,5,'s2a-face'):'');
      } else if(type==='receipt'){
        cls='receipt';width=600;height=144;html=front(340,21,.67,-3);
      } else if(type==='compare'){
        cls='compare';width=380;height=156;html=front(149,24,.62);
      } else if(showPitch) {
        width=800; height=460;
        const topId=override('ovtop')?.id || (set?id:v.currentSet?.id) || 'base';
        const pos= small?[139,170,1.49]:[35,187,1.29];
        html=pitch(team,small)+front(...pos);
        if(part==='ovfjc') html+=put(sets[topId]?info(topId,team):put(panel('ovtop',topId,team,override('ovtop')?.name,'정보창'),0,0,.71),527,21,1,0,'s2a-face');
        if(keep&&!small) html+=plate(35,130,330,42,'#0d1a20e0',5)+label(50,151,keep.name+' 단품 유지',18,mint,800,'start',299);
      } else if(stage&&cat==='album') {
        width=800;height=410;html=put(album(id,team,season),41,0,1,0,'s2a-face');
      } else if(stage) {
        width=800;height=450;html=front(85,68,1.84);
      } else {
        const rings=(set||slots.includes(cat)&&sets[id])?dot(224,108,139,'none','#ffffff24',1.5)+dot(224,108,113,'none','#ffffff24',1.5):'';
        html=rings+(id==='hand'&&cat==='cap'?front(39,36,.84,-6):cat==='ccase'?front(14,7,1):cat==='sbst'?front(15,5,1):cat==='ovchat'?front(50,21,.82):front(57,23,.78));
      }
      return `<span class="s2a-art s2a-${cls}" aria-hidden="true" style="--s2a-color:${color}"><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" focusable="false">${html}</svg></span>`;
    }
    return build;
  })();


  function multiple(c){return /^(emote|gpack|big)$/.test(c);}
  function active(s,key){
    const [c,id]=split(key);
    if(c==='set'){
      const set=X.sets.find(r=>r[0]===id);
      return !!set && Object.entries(set[2]).every(([k,v])=>(s.eq||{})[k]===v);
    }
    return multiple(c) ? !!(s.own[key] && !(s.shop2Off||{})[key]) : id!=='base' && s.eq[c]===id;
  }
  function equip(s,key,on=true){
    const [c,id]=split(key);
    if(/^(ptdeco|ptknit|pfin|use)$/.test(c))return false;
    if(c==='set'){
      const set=X.sets.find(r=>r[0]===id);
      return !!set && Object.entries(set[2]).every(([k,v])=>equip(s,k+'.'+v,on));
    }
    if(multiple(c)){
      const off=s.shop2Off||(s.shop2Off={});
      if(on) delete off[key]; else off[key]=1;
    } else {
      if(c==='voice' && on && (!s.eq.voice||s.eq.voice==='base')){
        try{s.shop2ToneBefore=JSON.parse(localStorage.getItem('yagobi.coach')||'{}').tone||'';}catch(e){s.shop2ToneBefore='';}
      }
      s.eq[c]=on?id:'base';
    }
    return true;
  }
  function detach(s){
    s.shop2Detached=1;
    if(X.detachLooks) X.detachLooks(s);
  }
  function toggle(key){
    const before=liveShop(), was=active(before,key);
    const ok=tx(s=>{
      if(active(s,key)!==was || !ledgerOwn(s,key) && !quote(key).owned)return false;
      if(!equip(s,key,!was))return false;
      detach(s);
    });
    if(ok)forgetUndo();
    notify(ok?(was?'벗었어요':'입었어요'):'저장하지 못했어요. 다시 확인해 주세요.');
    return ok;
  }


  function partFamily(key){
    var p = split(key);
    return B.family(p[0], p[1]) ? 'ovset.' + p[1] : '';
  }
  function ledgerOwn(s, key){
    var p = split(key), group = partFamily(key);
    return p[1] === 'base' || !!s.own[key] || !!(group && (s.own[group] ||
      B.slots.every(function(c){ return !!s.own[c + '.' + p[1]]; })));
  }
  function receiptLinks(s, key){
    var group = partFamily(key);
    if (!group) return [];
    var eligible = B.receipts(s, split(key)[1]), linked = s.shop2Links && s.shop2Links[group];
    if (!s.own[group]) return eligible;
    // Historical folded purchases have no links. Their single receipt already carries the total.
    return Array.isArray(linked) ? eligible.filter(function(k){ return linked.indexOf(k) !== -1; }) : [];
  }
  function receiptValue(s, k){
    var p = s.paid && s.paid[k];
    return p && Number.isSafeInteger(p[0]) && p[0] >= 0 ? p[0] : null;
  }
  function missingReceipt(s, id){
    return B.slots.some(function(cat){
      var key = cat + '.' + id;
      return !!s.own[key] && receiptValue(s, key) === null;
    });
  }


  // Resolve ownership, eligibility and the amount again inside the final write.
  function saleBlock(k){
    var p = split(k), c = p[0], id = p[1], it = X.item(c,id);
    if (!it || /^(ptdeco|ptknit|pfin|title|use)$/.test(c) || X.hide[c] || X.hideIt[k]) return '판매 대상이 아니에요';
    if (/^(cap\.(press|l3)$|q15\.|scb\.|engr\.)/.test(k)) return '표시 확인 중 · 판매 보류';
    if (it[4] && !X.reqOk(it[4])) return '구매 조건을 먼저 채워 주세요';
    return '';
  }
  function outfitKeys(id){
    var st = X.sets.find(function(row){ return row[0] === id; });
    return st ? Object.keys(st[2]).map(function(c){ return c + '.' + st[2][c]; }) : [];
  }
  function ledgerQuote(s, key){
    var p = split(key), id = p[1], group = partFamily(key), unit = X.CUR.per;
    var q = { key:key, requested:key, list:0, due:0, credit:0, owned:false, keys:[], linked:[], blocked:'', wallet:0 };
    if (!s || !s.own) { q.blocked = '장부를 확인해 주세요'; return q; }
    q.wallet = Math.max(0, s.earned - s.spent) / unit;
    if (p[0] === 'set') {
      q.all = outfitKeys(id);
      q.keys = q.all.filter(function(k){ return !ledgerOwn(s,k); });
      if (!q.all.length) q.blocked = '코디를 확인해 주세요';
      q.owned = !q.keys.length && !!q.all.length;
      q.keys.forEach(function(k){
        q.blocked = q.blocked || saleBlock(k);
        if (partFamily(k)) q.blocked = '세트와 코디는 따로 구매해요';
        q.list += price(k);
      });
      q.due = Math.round(q.list * 0.8);
      q.credit = q.list - q.due;
    } else {
      q.owned = ledgerOwn(s,key);
      if (!q.owned) q.blocked = saleBlock(key);
      if (X.item(p[0], id)) q.list = price(key);
      q.due = q.owned ? 0 : q.list;
      if (group && !q.owned) {
        var linked = receiptLinks(s, group), raw = linked.reduce(function(v,k){ return v + receiptValue(s,k); },0);
        var total = price(group), balance = Math.max(0, Math.round(total * unit) - raw) / unit;
        if (missingReceipt(s,id)) {
          if (key === group || balance <= q.list) q.blocked = '구입 내역 확인 후 완성할 수 있어요';
        } else if (key === group || balance <= q.list) {
          q.blocked = q.blocked || saleBlock(group);
          q.key = group;
          q.linked = linked;
          q.list = total;
          q.credit = raw / unit;
          q.due = balance;
        }
      }
      if (!q.owned) q.keys = [q.key];
    }
    if (!q.owned && (!(q.list >= 0) || !Number.isSafeInteger(Math.round(q.due * unit)))) q.blocked = '가격을 확인해 주세요';
    if (X.ov || (Y.state.data || {}).archive) q.blocked = '읽기 전용이에요';
    else if (!s.ret4) q.blocked = '장부를 저장하지 못했어요';
    var records = q.linked.map(function(k){ return [k, s.paid[k]]; });
    q.token = JSON.stringify([ledgerStamp(s), key, q.key, q.list, q.due, q.blocked, q.owned, records,
      q.keys.map(function(k){ return [k, price(k)]; })]);
    return q;
  }
  function quote(key){ return ledgerQuote(X.shop(),key); }

  // Largest remainders, then key order. The saved shares always add up to the charged integer Y.
  function outfitShares(q){
    var left = q.due, out = {};
    var rows = q.keys.map(function(k){
      var product = price(k) * q.due;
      out[k] = q.list ? Math.floor(product / q.list) : 0;
      left -= out[k];
      return { k:k, rem:q.list ? product % q.list : 0 };
    }).sort(function(a,b){ return b.rem - a.rem || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0); });
    for (var i=0; i<left; i++) out[rows[i].k]++;
    return out;
  }
  function buy(expected, extra){
    if (!expected || !expected.token || expected.blocked || expected.owned) return false;
    return tx(function(s){
      var q = ledgerQuote(s, expected.requested), charge = Math.round(q.due * X.CUR.per);
      if (q.token !== expected.token || q.blocked || q.owned || charge < 0 || charge > s.earned - s.spent) return false;
      var at = Date.now(), shares = q.all && outfitShares(q), order = split(q.key)[1];
      s.spent += charge;
      s.paid = s.paid || {};
      q.keys.forEach(function(k){
        s.own[k] = 1;
        s.paid[k] = shares ? [shares[k] * X.CUR.per, at, order, Math.max(at, (+s.rev || 0) + 1)] : [charge,at];
        if (s.wish) delete s.wish[k];
      });
      if (s.wish) delete s.wish[q.key];
      if (partFamily(q.key)) B.fold(s,order);
      if ((q.all || q.keys).some(function(k){ return equip(s,k,true) === false; })) return false;
      detach(s);
      return !extra || extra(s,q.key) !== false;
    });
  }

  function ledgerRefund(s, key){
    var p = split(key), c = p[0], id = p[1], it = X.item(c,id), group = partFamily(key);
    if (!s || !it || !ledgerOwn(s,key) || id === 'base' || /^(ptdeco|ptknit|pfin|title|engr|use)$/.test(c)) return null;
    if (X.secret(c,id) || /^(trk|dex|engr):/.test(it[4]) || !(it[2] > 0) || (/^s\d\d$/.test(id) && +id.slice(1) !== Z.yy())) return null;
    if (group && group !== key && ledgerOwn(s,group)) return null;
    var P = (s.paid || {})[key], keys = [key];
    if (group === key) {
      keys = keys.concat(receiptLinks(s,key));
      if (!s.own[key]) keys.shift();
    } else if (P && P[2]) {
      keys = Object.keys(s.paid).filter(function(k){
        var a = s.paid[k];
        return !!(s.own[k] && a && a[2] === P[2] &&
          (P[3] != null ? a[3] === P[3] : a[3] == null && Math.abs(a[1] - P[1]) < 5000));
      });
    }
    if (keys.some(function(k){ return /^(ptdeco|ptknit|pfin|use)\./.test(k) || receiptValue(s,k) === null; })) return null;
    var paid = keys.reduce(function(v,k){ return v + receiptValue(s,k); },0);
    var amount = Math.round(paid / X.CUR.per / 2);
    if (!amount) return null;
    var left = Math.max(0, 3 - (s.rfd && s.rfd.sea === ledgerSeason() ? +s.rfd.n || 0 : 0));
    return { amount:amount, keys:keys, left:left, token:JSON.stringify([ledgerStamp(s), key, keys, paid, left]) };
  }
  function refundInfo(key){ return ledgerRefund(X.shop(), key); }
  function refund(key, token){
    var expected = refundInfo(key);
    if (!expected || !expected.left || (token && token !== expected.token)) return false;
    return tx(function(s){
      var r = ledgerRefund(s,key);
      if (!r || !r.left || r.token !== expected.token) return false;
      var clear = r.keys.slice(), id = split(key)[1];
      if (partFamily(key) === key) {
        // Derived rights disappear along with the set. Earlier free gifts remain in place.
        B.slots.concat(['ovset']).forEach(function(c){
          var k = c + '.' + id;
          if (!s.own[k] && clear.indexOf(k) < 0) clear.push(k);
        });
        if (s.shop2Links) delete s.shop2Links[key];
      }
      clear.forEach(function(k){
        var p = split(k), c = p[0], value = p[1], L = s.looks && s.looks.L;
        if (s.eq[c] === value || (X.cat(c) || {}).multi) equip(s,k,false);
        if (s.eq[c] === value) s.eq[c] = 'base';
        if (s.shop2Off) delete s.shop2Off[k];
        Object.keys(L || {}).forEach(function(n){
          var eq = L[n] && L[n].eq;
          if (eq && eq[c] === value) delete eq[c];
        });
      });
      r.keys.forEach(function(k){ delete s.own[k]; delete s.paid[k]; });
      var raw = r.amount * X.CUR.per, fromSpend = Math.min(Math.max(s.spent,0),raw);
      s.spent -= fromSpend;
      s.earned += raw - fromSpend;
      s.rfd = { sea:ledgerSeason(), n:4-r.left };
      s.rlog = s.rlog || [];
      s.rlog.unshift({ k:key, v:raw, at:Date.now(), n:r.keys.length, keys:r.keys });
      if (s.rlog.length > 30) s.rlog.length = 30;
      return true;
    });
  }

})();
