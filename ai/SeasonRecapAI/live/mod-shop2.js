/* Y코인 상점 · loaded only by an explicit shop request. */
(function () {
  'use strict';
  const Y=window.YG, S=Y && Y.shop;
  if(!S || !S.__x || S.__x.ov || /[?&]overlay=1(?:&|$)/.test(location.search)) return;
  const X=S.__x, Z=S.__x3, B=X.bridge;

  const feature={}, slots=['ovfjc','ovpp','ovtop','ovgoal','cap','ovother'];
  const classicSlots=['ovtop','ovchat','ovpp','ovgoal','cap'];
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
    // The preview lives only in this shop view. Choose by identity, never by squad order.
    function playerSample(v,showPicker){
      const members=data().squad, squad=Array.isArray(members)?members:[];
      const key=p=>String(p.id||0)+'|'+p.name;
      const selected=v.samplePlayer&&squad.find(p=>p?.name&&key(p)===v.samplePlayer);
      const full=String(selected?.name||'예시');
      const name=Array.from(full).length>16?Array.from(full).slice(0,15).join('')+'…':full;
      const number=/^\d{1,3}$/.test(selected?.number)?selected.number:'9';
      const options=showPicker?squad.filter(p=>p?.name).map(p=>
        '<option value="'+esc(key(p))+'"'+(p===selected?' selected':'')+'>'+esc(p.name)+'</option>').join(''):'';
      const picker=options?'<label class="ys2-sample">예시 선수<select data-do="sample-player"><option value="">예시</option>'+options+'</select></label>':'';
      return {name,number,picker};
    }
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
        + label(17,21,'점유율',15,dim) + end(228,21,team.length>5?team.slice(0,4)+'…':team,14,dim,750,135)
        + label(17,60,'57%',29,accent,900) + end(228,61,'43%',24,ink,750)
        + plate(17,87,211,9,line,1) + plate(17,87,120,9,accent,1)
        + (id==='bcast'?plate(0,0,244,3,accent):'');
    }

    function card(id,team,slot,p) {
      const [bg,head,cell,line,ink,dim,accent,assist,r]=sets[id]||sets.base;
      const folio=id==='folio', bcast=id==='bcast', orbit=id==='orbit';
      if (slot==='ovtop') return put(info(id,team),0,4,1.4);
      const names = {ovfjc:'71′   GOAL',ovpp:'선수 기록',ovgoal:'71′   득점',cap:'비서   71′',ovother:'타 구장 소식'};
      const panel=plate(0,0,342,171,bg,r,line)+plate(0,0,342,40,bcast?claret:head,r)
        + plate(0,31,342,9,bcast?claret:head) + plate(0,40,342,1,line)
        + (bcast?plate(0,0,342,3,accent):plate(0,0,6,171,claret,r/2))
        + label(21,20,names[slot],17,bcast?'#ffe09a':accent,900)
        + end(322,20,team,14,ink,750,178);
      if(slot==='ovpp') return panel + [p.name,'예시','예시','예시'].map((name,i)=>
        plate(9,43+i*31,324,30,i%2?cell:bg,r/3)+label(23,58+i*31,name,17,ink,750,'start',175)
        +end(264,58+i*31,['1골','1도움','패스 24','대기'][i],14,dim)
        +end(316,58+i*31,['8.1','7.8','7.6','–'][i],18,i?assist:accent,850)).join('');
      if(slot==='ovgoal') return panel + mid(171,87,'G O A L',43,accent,950)
        + mid(171,134,p.name+'   2 – 1   원정',21,ink,800,300);
      if(slot==='cap') return panel + label(21,86,p.name+' 교체를 준비해요.',25,ink,850,'start',300)
        + label(21,134,'교체 권유',16,assist) + end(319,134,'#'+p.number,16,accent);
      if(slot==='ovother') return panel + label(18,82,'68′    득점',18,assist)
        + label(18,130,'홈',24,ink,850) + mid(171,129,'1 – 0',32,accent,950) + end(318,130,'원정',24,ink,850);
      const x=folio?21:105, n=folio?287:53;
      return panel + (orbit?dot(n,96,34,claret):plate(n-33,58,66,76,claret,r))
        +mid(n,96,p.number,39,'#fff',950,60)+label(x,78,p.name,35,ink,950,'start',215)
        +plate(x,105,84,28,cell,r)+mid(x+42,119,'시즌 7골',15,accent,800)
        +label(21,151,'도움    예시',14,assist);
    }

    function pitch(team,mini,p) {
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
        +mid(657,251,p.name,18,white,900,220)+mid(619,396,'예시',18,white,800);
      return scene;
    }
    function shirt(num) {
      return path('M-13 -46L-26 -42L-48 -23L-35 -3L-25 -10L-26 49H26L25 -10L35 -3L48 -23L26 -42L13 -46Q0 -38 -13 -46Z','#77223d',1,'#91283e')
        +path('M-48 -23L-41 -29V-12ZM-28 -40L-18 -45V-20H-28ZM-5 -39H5V-20H-5ZM18 -45L28 -40V-20H18ZM41 -29L48 -23L41 -12ZM-25 33H-17V49H-25ZM-5 33H5V49H-5ZM17 33H25V49H17Z','none',0,'#e7b344')
        +path('M-13 -46Q0 -25 13 -46','#e7b344',3,'#391a26')+mid(0,8,num,39,'#fff4d5',950);
    }
    function album(id,team,season,p) {
      const covers = {index:['#19262d','#77898f','#e9e5d6'],cream:['#eee0b9','#ab8b68','#fff7dd'],leather:['#54382a','#b88e57','#e7d2a5'],carbon:['#1e2125','#5e6670','#e1e6ed'],gold:['#302410','#eacc76','#f6deb3']};
      const [bg,rim,cardBg]=covers[id]||['#2b3442','#606d82','#eff2f4'];
      const dark=id==='cream', ink=dark?'#251b10':white, stamp=dark?'#6d4323':gold;
      const year = season.replace(/^20(\d\d)[\s/~-]+(?:20)?(\d\d).*$/,'$1 / $2');
      const tabs = id==='index'?['FW','MF','DF','GK'].map((pos,i)=>
        plate(679,49+i*72,42,65,[gold,'#526579','#43655c','#756759'][i],6)
        +mid(704,81+i*72,pos,14,i?white:'#221407',900)).join(''):'';
      const cards=[p.name,'예시','예시'].map((name,i)=>put(
        plate(0,0,184,214,cardBg,5,'#fff9')+plate(7,7,170,141,'#441f2e')
        + path('M7 7H177L7 148Z','none',0,'#752639')
        + repeat(10,j=>plate(8+j*18,7,1,141,'#ffffff0d'))+repeat(8,j=>plate(7,10+j*18,170,1,'#ffffff0d'))
        +dot(92,87,72,'none','#ffffff26',1.4)+put(shirt([p.number,18,11][i]),92,77,1.12)
        +label(13,179,name,20,'#211e1a',900,'start',108)+end(169,179,['8.1','7.6','7.3'][i],20,'#00634e',900),67+i*198,124)).join('');
      return tabs+plate(12,29,676,350,bg,9,rim,2)+plate(20,37,660,334,'none',6,rim)
        +plate(45,40,1,331,rim)+plate(67,103,580,1,rim)+repeat(11,i=>plate(4,49+i*30,25,6,'#c5ccca',3,'#fff9'))
        + label(67,71,team,25,ink,900,'start',406) + end(649,71,year,21,stamp,800,152)
        + cards + label(67,355,team.toUpperCase()+'    /    '+season,14,dark?'#453320':muted,650,'start',410)
        +end(649,355,'01    /    04',13,ink);
    }

    // Borrow existing local sample selectors without creating the live window or calling shSample.
    function legacy(cls,content,x,y,w,h,scale=1) {
      return put(`<foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="s2a-static ${cls}">${content}</div></foreignObject>`,x,y,scale);
    }
    function nativeBand(cat,id,team,p) {
      if(cat==='bg') return legacy(`sh-bg ysk-bg-${id}`,'<i></i>',0,0,342,171)
        +plate(70,56,202,60,'#0a1019df',5)+mid(171,72,team,14,white,700,192)+mid(171,99,'2 – 1    71′',22,white,900);
      if(cat==='goal') return legacy(`sh-goal ysk-goal-${id}`,'<b>GOAL</b>',17,20,154,47,2)
        +mid(171,140,'71′   '+p.name+'    2 – 1',20,white,900,302);
      return legacy(`sh-cap sk-${id}`,'<i></i><span><b>비서　71′</b><em>'+esc(p.name)+' 교체 준비</em></span>',0,32,171,54,2);
    }

    function chat(cat,id,name,player) {
      const palette=cat==='ovchat'&&({
        scarf:['#21171f','#ffcf75','#a6caff',white],
        group:['#e8f1f8','#16507f','#852545','#102444'],
        radio:['#221c17','#ffca64','#a2caff',white],
        bus:['#101f2e','#ffdb79','#9fd0ff',white],
        glass:['#17202e','#a7e6ff','#ffbca0',white],
        forum:['#f6f8fb','#1e4f89','#912452','#12294b'],
        prog:['#f8f0dd','#84203a','#1a547f','#20283b'],
        s27:['#22171d','#ffc857','#ffae92',white],
      // end chat palettes
      })[id];
      if(Array.isArray(palette)) {
        const [panel,home,away,ink]=palette;
        let p=plate(0,0,342,171,panel,9,home,1.5)+label(20,34,name,21,home,850,'start',298)+plate(20,56,302,1,home);
        if(id==='scarf') p+=repeat(18,n=>plate(5+n*18.5,0,18.5,7,n%2?gold:claret));
        if(id==='radio') p+=repeat(34,n=>plate(5+n*10,1,1.5,n%4?5:10,home));
        if(id==='glass') p+=plate(4,4,334,163,'none',6,'#66869d');
        if(id==='group') p+=plate(119,70,190,32,'#fff',13)+plate(119,116,170,32,'#fbe7ef',13);
        if(id==='bus') p+=plate(15,57,2,103,home)+plate(11,82,10,10,home,5)+plate(11,127,10,10,home,5);
        if(id==='forum'||id==='prog') p+=plate(20,108,302,1,home+'58');
        return p+label(29,86,'서포터',18,home)+label(130,86,player.name+', 한 골 더!',19,ink,750,'start',170)+
          label(29,132,id==='forum'?'↳ 원정길':'원정길',18,away)+label(130,132,'아슬아슬해',19,ink);
      }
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
      return body +label(22,85,'서포터',19,gold,800)+label(101,85,player.name+', 한 골 더!',20,white,750,'start',220)
        +label(22,132,me?(cat==='title'?name:'감독님'):'홈 팬',18,me?accent:mint,800,'start',me?133:72)
        +label(me?173:101,132,'패스 좋았다',20);
    }
    function caption(id,p) {
      const hand=id==='hand', rule=id==='rule';
      if(hand||rule) {
        return plate(0,0,342,171,rule?'#fff4da':'#fbe9bb',5,'#fff5cd')
          +repeat(7,i=>plate(0,20+24*i,342,1,'#91794a44'))+plate(33,0,1,171,'#b7443c88')
          +(hand?plate(107,-10,124,21,'#c5ac85af')+path('M55 119Q147 110 294 118','#a83924',2):'')
          +label(54,50,'비서    71′',20,'#87512b',800)
          +label(54,98,p.name+' 교체를 준비해요.',24,'#43291a',750,'start',264);
      }
      if(/^(mint|pink|lav|sky|paper|sticky|chalk|glass|wood|carbon|marble|team|team2|pixel|retro|lcd|crt|term|ticker|card|pitch|var|sakura|summer|autumn|winter|spooky|xmas|boxing|ruby|sapph|emer|fire|ice|galaxy|rainbow|diamond)$/.test(id)) return nativeBand('cap',id,'',p);
      const bg=id==='comic'?'#ffffff':id==='chat'?'#20343a':navy;
      const ink=id==='comic'?navy:white, accent=id==='comic'?'#683124':tint(id);
      return plate(0,20,342,130,bg,id==='cast'?0:15,accent,2)
        +label(19,52,'비서    71′',20,accent,800)+label(19,103,p.name+' 교체를 준비해요.',25,ink,750,'start',304);
    }
    function caseCard(id,p) {
      const frame={wood:'#b17e50',slab:'#768795',toploader:'#b7d2e4',onyx:'#07080a'}[id]||'#29313f';
      return put(plate(0,0,147,168,frame,7,id==='onyx'?gold:'#ffffff63',2)
        +plate(9,9,129,150,'#251d1c',4,'#f6e4bf',4)+plate(10,124,127,33,'#f3e5c8')
        +mid(74,141,p.name,19,'#462d18',900,115)+put(shirt(p.number),74,67,1.05),90,6,1,-4);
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
      return put(`<foreignObject width="170" height="72"><div xmlns="http://www.w3.org/1999/xhtml" class="s2a-score"><span class="sh-sbst k-${id}"><i class="t h">${esc(team.slice(0,2).toUpperCase())}</i><b class="d h">2</b><em></em><b class="d a">1</b><i class="t a">원정</i><u></u></span></div></foreignObject>`,1,4,2)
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

    function panel(cat,id,team,name,kind,p) {
      const accent=tint(id), light=/note|memo|paper|prog|file|kraft|marble|poster|slip/.test(id);
      const ink=light?'#25211d':white, bg=light?'#efeadc':navy, hi=light?'#892145':accent;
      const head = (title,tag=name)=>plate(0,0,342,171,bg,9,hi,1)
        +label(17,26,title,18,hi,850,'start',151)+end(325,26,tag,15,ink,750,147)
        +plate(16,48,310,1,hi+'75');
      const stack=lines=>lines.map((str,i)=>label(17,71+i*34,str,17,ink,720,'start',306)).join('');
      if(cat==='bg'||cat==='goal') return nativeBand(cat,id,team,p);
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
        +label(89,37,team,17,'#3a4247',800,'start',237)+label(89,81,p.name,34,'#131e26',950,'start',237)
        +label(89,132,'시즌 7골   ·   도움 예시',15,'#47423f');
      if(cat==='ovfjc') return plate(0,0,342,171,navy,8,accent,6)+plate(13,15,316,38,accent,2)
        +label(26,34,'71′  GOAL',18,navy,900)+end(313,34,name,16,navy,800,143)
        +label(26,90,p.name,31,white,950,'start',222)+end(314,90,p.number,32,accent,900,58)+label(26,137,'시즌 7골   ·   도움 예시',17);
      if(cat==='ovtop') return head('점유율')+label(18,91,'57%',30,hi,900)+end(322,91,'43%',26,ink)
        +plate(18,128,305,13,hi+'66',2)+plate(18,128,174,13,hi,2);
      if(cat==='ovcard') return head('경고 · 퇴장')+plate(19,67,22,31,'#edc53b',3)+plate(19,116,22,31,'#c73d44',3)
        +label(61,83,'38′    경고    '+p.number+'    '+p.name,19,ink,750,'start',260)+label(61,132,'81′    퇴장    11    원정',19,ink);
      if(cat==='ovsub') return head('71′   교체')+label(22,86,'IN       '+p.number+'    '+p.name,22,light?'#00644e':mint,750,'start',300)+label(22,131,'OUT   18    예시',22,light?'#8d2933':'#ffaf99');
      if(cat==='ovrank'||cat==='mclt'||cat==='ltb') return head('실시간 순위')+stack(['5      예시    ·    34','6      '+team+'    ·    33    ▲2','7      예시    ·    32']);
      if(cat==='flow'||cat==='xgs'||cat==='flg') {
        const xg=cat==='xgs';
        return head(xg?'누적 xG':'경기 흐름')+repeat(4,i=>plate(16,65+24*i,310,1,'#ffffff27'))
          +`<g class="sh-flow ysk-${cat}-${id}">`
          +path(xg?'M16 138H83V113H190V95H248V72H325':'M16 121Q51 54 106 92T200 101T251 77T325 92',hi,4).replace('<path ','<path class="ln us" ')
          +path(xg?'M16 138H94V121H239V103H325':'M16 125Q75 108 121 126T212 119T325 116','#f6a4ab',3).replace('<path ','<path class="ln them" ')+'</g>'
          +(xg?'':[[106,92],[251,77]].map(([x,y])=>id==='stitch'?plate(x-1,y,2,25,white)+dot(x,y,7,navy,white,3)
            :mid(x,y,({flag:'⚑',fire:'🔥',star:'★',ball:'⚽'}[id]||'●'),21,white)).join(''))
          +label(16,151,'0′',14,ink)+mid(171,151,'45′',14,ink)+end(325,151,'90′',14,ink);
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
      if(cat==='mcsea'||cat==='scb'||cat==='cback') return head(kind)+[p.name,'예시','예시'].map((n,i)=>
        label(17,71+i*34,[p.number,18,11][i]+'    '+n,17,ink,720,'start',174)
        +end(322,71+i*34,['7골   3도움','4골   4도움','3골   1도움'][i],17,ink)).join('');
      if(cat==='dbg') return [9,18,11].map((n,i)=>put(plate(-49,-68,98,136,navy,5,accent,3)+shirt(n),65+i*106,85,.93)).join('');
      if(cat==='cpack') return plate(99,3,144,166,bg,4,hi,2)+repeat(3,i=>plate(104,10+7*i,134,2,hi))
        +mid(171,64,'시즌 카드',18,ink,900)+mid(171,104,team,16,hi,750,120)+plate(104,154,134,4,hi);
      if(cat==='jar') return head('시즌 보너스')+plate(24,79,65,70,accent+'22',14,hi,3)+plate(31,68,51,12,hi,2)
        +dot(57,122,15,gold)+mid(57,122,'Y',19,navy,900)+label(117,108,'시즌 종료 시 지급',21,ink);
      if(cat==='troom'||cat==='cer'||cat==='engr') return head('우승 기록')+plate(19,147,305,5,hi,2)
        +path('M144 64H198Q195 104 180 110L179 127H191V140H151V127H163L162 110Q147 104 144 64Z',gold,2,'#c59030')
        +path('M144 72H126Q125 99 156 100M198 72H216Q217 99 186 100',gold,5);
      const events={
        mcsay:['비서',p.name+' 오늘 평점이 8.1이에요.'],mcsub:['교체 제안','예시  61%  →  '+p.name],q15:['15분 요약','60′ – 75′     슈팅 3    유효 2'],
        mctl:['71′   득점',p.name+'   ·   도움 예시'],tl:['71′   득점','⚽   득점     🟨   경고     🟥   퇴장'],mcft:['경기 종료','2 – 1 승      승점 +3'],htb:['전반 종료','1 – 1      점유율 57%'],
        ovko:['킥오프',team+'    VS    원정'],bmi:['빅매치',team+'    VS    원정'],opn:['시즌 첫 일정',team+'    VS    원정'],nxc:['08. 27     경기 날',team+'    VS    원정'],
        ovwh:['경기 종료',team+'   2 – 1   원정'],ovft:['경기 종료',team+'   2 – 1   원정'],ntag:['시즌 7호','71′    '+p.name+'    2 – 1'],gpack:['비서   71′','골이에요! 드디어 앞서갑니다!'],
        goal:['G O A L','71′    '+p.name+'    2 – 1'],ovgoal:['G O A L','71′    '+p.name+'    2 – 1'],big:[team,name],use:[({rem:'선수 카드',gold:'달성한 업적',frame:'적중 티켓'})[id]||'기존 예약',name],nplate:['감독님',team]
      };
      const [title,desc] = events[cat]||[team,kind];
      return head(title,name)+mid(171,107,desc,23,ink,900,300)+plate(136,142,70,3,hi,2);
    }

    function build(item,type='tile',slot=0,v={}) {
      const source = item || {cat:v.selected?.cat,id:'base',name:'기본'};
      const team = String(source.team || data().club || '예시');
      const season = String(source.season || v.season || data().season || '예시');
      const stage = type==='scene'||type==='mini', small=type==='mini';
      const cat = source.cat || 'ovset';
      const id = /^[a-zA-Z0-9_-]+$/.test(source.id) ? source.id : 'base';
      const single=cat==='ovset'&&!sets[id], set=cat==='ovset'&&!single;
      const override = s=>(v.overrides||[]).find(x=>x.cat===s);
      const part = set?(slots[slot]||'ovfjc'):cat;
      const keep = (stage||type==='receipt')&&set&&override(part);
      const look = keep?.id || id;
      const current = keep || source;
      const color=sets[look]?.[9] || tint(look)+'49';
      const showPitch=stage&&(set||/^(ovfjc|ovpp|ovtop|ovgoal|ovother|ovrank|ovko|ovcard|ovsub|ovft|ovwh)$/.test(cat)||(cat==='cap'&&sets[id]&&id!=='base'));
      const p=playerSample(v,type==='scene'&&(showPitch||/^(album|ccase|ovchat|ovnick|title|goal|cap|mcsea|scb|cback|mcsay|mcsub|mctl|ntag)$/.test(part)));
      let cls=showPitch?'pitch':cat==='album'?'book':cat==='ovchat'&&id==='scarf'?'scarf':cat==='sbst'&&id==='nmatch'?'lights':cat==='ccase'&&id==='wood'?'wood':cat==='cap'&&id==='hand'?'note':'grid';
      const jpeg=(single||cat==='dth'||cat==='ltb')&&Y.shopImg?.[cat]?.[id];
      let sample='';
      if(typeof jpeg==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(jpeg)){
        sample=`<image href="${esc(jpeg)}" width="342" height="171" preserveAspectRatio="xMidYMid meet"/>`;
      } else if(slots.includes(part)&&sets[look]) sample=card(look,team,part,p);
      else if(/^(ovchat|ovbadge|ovnick|ovpred|ovng|emote|title)$/.test(part)) sample=chat(part,look,current.name,p);
      else if(part==='album') sample=put(album(id,team,season,p),17,0,.42);
      else if(part==='cap') sample=caption(look,p);
      else if(part==='ccase') sample=caseCard(id,p);
      else if(part==='use'&&id==='frame'&&source.ticket){
        const t=source.ticket;
        sample=plate(9,6,324,160,'#30271d',6,'#ca984b',5)+plate(19,16,304,140,'#112532',3,'#ead4a5',2)
          +mid(171,42,'YagoBet   ·   적중 기록',19,gold,800)+mid(171,83,t.day+'   ·   '+t.n+'경기',24,white,900,276)
          +mid(171,125,'×'+t.o+'   ·   이익 '+fmt(t.w),20,mint,850,274);
      }
      else if(part==='sbst') sample=score(id,team);
      else if(part==='horn') sample=sound(id,current.name);
      else if(part==='paper') sample=news(id,team);
      else sample=panel(part,look,team,current.name||'기본',current.kind||'경기 기록',p);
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
        const pos= small?[108,90,1.7]:[35,187,1.29];
        html=pitch(team,small,p)+front(...pos);
        if(part==='ovfjc'&&!small) html+=put(sets[topId]?info(topId,team):put(panel('ovtop',topId,team,override('ovtop')?.name,'정보창',p),0,0,.71),527,21,1,0,'s2a-face');
      } else if(type==='scene'&&cat==='sbst') {
        width=800; height=380;
        html=plate(7,28,388,324,'#edf1f7',12)+plate(405,28,388,324,'#101622',12,'#728093')
          +mid(201,82,'밝은 배경',24,navy)+mid(599,82,'어두운 배경',24,white)
          +front(30,105,1)+front(428,105,1);
      } else if(stage&&cat==='album') {
        width=800;height=410;html=put(album(id,team,season,p),41,0,1,0,'s2a-face');
      } else if(stage) {
        width=800;height=450;html=front(85,68,1.84);
      } else {
        const rings=(set||slots.includes(cat)&&sets[id])?dot(224,108,139,'none','#ffffff24',1.5)+dot(224,108,113,'none','#ffffff24',1.5):'';
        html=rings+(id==='hand'&&cat==='cap'?front(39,36,.84,-6):cat==='ccase'?front(14,7,1):cat==='sbst'?front(15,5,1):cat==='ovchat'?front(50,21,.82):front(57,23,.78));
      }
      let status='';
      if(type==='scene'&&v.selected?.six){
        const own=override(slots[slot]), before=v.currentSet?.name||'먹빛';
        const caption=own?(own.goalFirst?'골 알림 띠 우선 · ':'단품 유지 · ')+own.name:v.current?'현재 · '+before+(jpeg?' · 고정 예시':''):
          v.selected.wear?'장착 중 · '+before:before+' → '+v.selected.name;
        status='<b class="'+(own?'ys2-gold':'ys2-mint')+'" title="'+esc(caption)+'">'+esc(caption)+'</b>';
      }else if(type==='scene'&&single){
        const held=(v.worn||[]).filter(x=>classicSlots.includes(x.cat)).map(x=>x.kind);
        const caption='고정 예시 · 단품 유지 '+held.length+'칸';
        status='<b>'+caption+'</b>'+(held.length?'<b class="ys2-gold" title="'+esc(held.join(' · '))+'">'+esc(held.join(' · '))+'</b>':'');
      }else if(type==='scene'&&jpeg){
        status='<b>고정 예시 · 화면 속 팀과 기록은 견본이에요.</b>';
      }
      const bar=p.picker||status?'<div class="ys2-sample-bar">'+p.picker+status+'</div>':'';
      return `<span class="s2a-art s2a-${cls}${bar?' s2a-with-bar':''}" aria-hidden="true" style="--s2a-color:${color}"><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" focusable="false">${html}</svg></span>${bar}`;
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
    notify(ok?(was?'벗었어요':'입었어요'):'저장에 실패했어요. 잔액과 보유 목록을 다시 확인해 주세요.');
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
    if (X.ov || X.noBuy() || (Y.state.data || {}).archive) q.blocked = '읽기 전용이에요';
    else if (!s.ret4) q.blocked = 'Y코인 장부를 저장하지 못했어요';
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
  function recordPurchase(s,q,charge){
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
  }
  function buy(expected, extra){
    if (X.noBuy() || !expected || !expected.token || expected.blocked || expected.owned) return false;
    return tx(function(s){
      var q = ledgerQuote(s, expected.requested), charge = Math.round(q.due * X.CUR.per);
      if (q.token !== expected.token || q.blocked || q.owned || charge < 0 || charge > s.earned - s.spent) return false;
      recordPurchase(s,q,charge);
      if ((q.all || q.keys).some(function(k){ return equip(s,k,true) === false; })) return false;
      detach(s);
      return !extra || extra(s,q.key) !== false;
    });
  }

  function ledgerRefund(s, key){
    if(X.noBuy()||data().archive)return null;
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
      var clear = refundClear(s,key,r);
      if (partFamily(key) === key && s.shop2Links) delete s.shop2Links[key];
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


  const places={"ovset":["tv","중계 세트"],"ovfjc":["tv","득점 카드 케이스"],"ovpp":["tv","선수 기록판"],"ovtop":["tv","정보창"],"ovgoal":["tv","골 장면"],"ovother":["tv","타 구장 득점"],"ovrank":["tv","순위 변동"],"ovko":["tv","킥오프"],"ovcard":["tv","경고·퇴장"],"ovsub":["tv","교체 소식"],"ovft":["tv","경기 종료 카드"],"ovwh":["tv","종료 카드 등장"],"sbst":["pitch","매치센터 점수판"],"goal":["pitch","골 알림 띠"],"horn":["pitch","골 소리"],"engr":["pitch","우승 명판"],"ntag":["pitch","시즌 득점 꼬리표"],"mcsay":["pitch","점수판 아래 한마디"],"bmi":["pitch","빅매치 시작"],"flow":["pitch","경기 흐름 선"],"flg":["pitch","그래프 골 표시"],"xgs":["pitch","누적 xG 선"],"q15":["pitch","15분 요약"],"mcst":["pitch","경기 기록 막대"],"mctl":["pitch","타임라인 득점 줄"],"tl":["pitch","타임라인 기호"],"mcsea":["pitch","득점·도움 표"],"mclt":["pitch","우리 팀 순위 줄"],"mxp":["pitch","포메이션 바탕"],"mxf":["pitch","선수 사진 테두리"],"rt":["pitch","평점 색"],"crown":["pitch","최고 평점 표시"],"mcsub":["pitch","교체 제안"],"htb":["pitch","하프타임"],"mcft":["pitch","매치센터 결과"],"bg":["pitch","경기 배경"],"ovchat":["chat","채팅 창 틀"],"ovnick":["chat","내 이름표"],"ovpred":["chat","예측 카드 겉면"],"ovng":["chat","다음 골 카드 겉면"],"ovbadge":["chat","내 순위 배지"],"emote":["chat","응원 문구"],"title":["chat","감독 칭호"],"cap":["user","비서 자막"],"frame":["user","비서 사진 액자"],"voice":["user","비서 문체"],"gpack":["user","득점 대사"],"dth":["book","홈 카드 테마"],"ltb":["book","홈 순위표"],"paper":["book","오늘 신문 미리보기"],"troom":["book","트로피 진열장"],"nplate":["book","감독 명패"],"opn":["book","시즌 첫 일정"],"cer":["book","우승 장면"],"nxc":["book","다음 경기 카드"],"scb":["book","이적 후보 보드"],"album":["cards","시즌 앨범 표지"],"ccase":["cards","앨범 케이스"],"cback":["cards","카드 뒷면"],"cpack":["cards","카드 포장"],"dbg":["cards","시즌 덱 바탕"],"jar":["cards","시즌 보너스 용기"],"big":["box","구단 기념물"],"use":["ticket","한 번 쓰기"],"set":["pitch","화면 코디"]};


  const areaNames={home:'상점 홈',tv:'중계',pitch:'경기 화면',chat:'팬 채팅',user:'비서',book:'홈 · 기록',cards:'클럽하우스',calendar:'이번 시즌',ticket:'한 번 쓰기',box:'큰 목표',wish:'찜한 상품',all:'전체 상품',mine:'내 옷장',ledger:'코인 장부',archive:'보관함'};
  const extras=()=>typeof special!=='undefined'?special:null;
  const town=c=>/^(ptdeco|ptknit|pfin)$/.test(c);
  const valid=k=>k&&k.includes('.')&& !town(split(k)[0]);
  const isSeason=id=>/^s\d\d$/.test(id);
  const setName=id=>({bcast:'방송',sprint:'스프린트',folio:'폴리오',orbit:'오비트',base:'먹빛'})[id]||id;
  function entry(key){
    if(!valid(key))return null;
    const [cat,id]=split(key), g=X.cat(cat), use=cat==='use', order=cat==='set';
    const row=order?X.sets.find(a=>a[0]===id):use?Z.USE[id]&&[id,Z.USE[id][2]]:X.item(cat,id);
    const s=liveShop(), held=!!s.own[key], base=id==='base';
    if(!row && !base && !held)return null;
    const [group,kind]=places[cat]||['archive',g?g.name.replace(/^\S+\s+/,''):cat];
    const q=use?{list:price(key),due:price(key),credit:0,owned:false,key}:quote(key);
    const six=cat==='ovset' && families.includes(id), slot=slots.indexOf(cat);
    let oldName=row?String(row[1]):id;
    if(order)oldName=oldName.replace(/^\S+\s+/,'').replace(/세트$/,'코디');
    const name=base?(cat==='ovset'?'먹빛':'기본'):(feature.names||{})[key]||oldName;
    const own=!!q.owned, wear=active(s,key), wish=!!(s.wish||{})[key], need=Math.max(0,q.due-X.wallet()/X.CUR.per);
    const i={key,cat,id,group,kind,area:areaNames[group],name,oldName,slot,six,own,wear,wish,price:q.due,list:q.list,due:q.due,credit:q.credit,need,
      target:use||cat==='big',included:slot>=0&&own&&!held&&!base,
      req:row&&!order&&row[4]||'',desc:use&&Z.USE[id]?Z.USE[id][3]:g&&g.note||'',info:'',blocked:q.blocked||'',location:kind,motion:'정지'};
    if(order){i.creditLabel='미보유 구성품 20% 할인';i.info=q.all.map(k=>X.item(...split(k))?.[1]||k).join(' · ');}
    if(i.target&&!own)i.blocked=i.blocked||(extras()?extras().reserve(i):'준비 중');
    if(use&&(X.noBuy()||data().archive||!s.ret4))i.blocked='읽기 전용이에요';
    if(cat==='title'&&!own)i.blocked='기록실에서 획득';
    if(six&&q.credit)i.benefit=(q.linked.length===1?places[split(q.linked[0])[0]][1]+' 보유 · ':'')+fmt(q.credit)+' 차감';
    if(six&&!i.benefit&&!wear&&!need)i.benefit='6칸 구성';
    if(wear&&slot>=0)i.benefit='단품 우선';
    if(i.included&&!wear)i.benefit='세트 포함';
    if(!own&&q.key!==key)i.benefit='더 저렴한 세트 완성';
    if(feature.guide)feature.guide(i);
    if(feature.estimate)feature.estimate(i);
    i.canBuy=!own&&!i.blocked&&!need;
    i.action=own?(wear?'벗기':base?'기본으로':'입기'):i.blocked?'조건 확인':need?fmt(need)+' 부족':(q.due?fmt(q.due):'0 Y')+' · '+(q.key!==key?'세트 완성':'구매 확인');
    return i;
  }
  function wornKeys(s){
    const keys=Object.entries(s.eq||{}).filter(([c,id])=>!town(c)&&id&&id!=='base'&&!multiple(c)).map(([c,id])=>c+'.'+id);
    return keys.concat(Object.keys(s.own||{}).filter(k=>multiple(split(k)[0])&&active(s,k)&&!k.endsWith('.base')));
  }
  function allKeys(){
    const s=liveShop(), found=new Set();
    X.SHOP.forEach(g=>{
      const c=g.cat;
      if(town(c)||!places[c]||X.hide[c])return;
      g.items.forEach(r=>{
        const k=c+'.'+r[0];
        if(r[0]!=='base'&&!X.hideIt[k]&&(c!=='title'||s.own[k])&&(!isSeason(r[0])||X.reqOk(r[4])||s.own[k]))found.add(k);
      });
    });
    X.sets.forEach(r=>found.add('set.'+r[0]));
    Object.keys(Z.USE).forEach(id=>found.add('use.'+id));
    return Array.from(found);
  }
  function section(k){
    const [c,id]=split(k);
    if(c==='ovset')return families.includes(id)?'six':'theme';
    return partFamily(k)?'parts':'other';
  }
  function selectGroup(k,group){
    const [c,id]=split(k);
    return group==='all'||group==='wish'&&!!(liveShop().wish||{})[k]||group==='calendar'&&isSeason(id)&&+id.slice(1)===Z.yy()||
      group==='tv'&&!!partFamily(k)||(places[c]||[])[0]===group;
  }
  function listing(v){
    const mine=v.view==='mine', tv=v.group==='tv'&&!v.q;
    let keys=mine?Array.from(new Set([...Object.keys(liveShop().own||{}),...allKeys().filter(k=>partFamily(k)&&ledgerOwn(liveShop(),k))])).filter(k=>valid(k)&&!k.endsWith('.base')&&ledgerOwn(liveShop(),k)):allKeys();
    if(v.collection)keys=keys.filter(k=>{
      const [c,id]=split(k);
      if(c!==v.collection||/^cap\.(l3|press)$/.test(k))return false;
      const it=X.item(c,id);
      return it?.[2]>0&&(isSeason(id)?+id.slice(1)===Z.yy():!/^(trk|dex):/.test(it[4]||''));
    });
    if(!mine && (!v.q||ui.local)) keys=keys.filter(k=>selectGroup(k,v.group));
    if(tv){
      v.tabs=[['six','6종 세트'],['theme','단일 중계 세트'],['parts','세트 단품'],['other','경기 순간']].map(([id,name])=>({id,name,count:keys.filter(k=>section(k)===id).length}));
      keys=keys.filter(k=>section(k)===v.tab);
    }
    let items=keys.map(entry).filter(Boolean);
    if(feature.search)items=feature.search(items,v);
    if(!v.q&&tv&&v.tab==='six'&&v.sort==='type'){
      const order=['sprint','folio','bcast','orbit'];
      items.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
    }
    v.title=v.collection?(places[v.collection]?.[1]||'도감')+' · 미보유':mine?'내 옷장':v.q?'검색 결과':areaNames[v.group];
    if(v.group==='wish')v.wishItems=items;
    v.items=items.slice(0,ui.limit);
    v.more=items.length-v.items.length;
    v.selected=items.find(i=>i.key===ui.selected)||items.find(i=>i.credit&&!i.own)||items[0];
    if(v.selected) ui.selected=v.selected.key;
  }
  function homeView(v,wishes){
    const chosen=wishes.map(entry).find(i=>i&&!i.own&&!i.blocked);
    v.hero=chosen||families.map(id=>entry('ovset.'+id)).find(i=>i&&!i.own&&i.credit)||entry('ovset.base');
    v.home=['sbst.nmatch','ovchat.scarf','cap.hand','ccase.wood'].map(entry).filter(Boolean);
    if(!v.worn.length){
      const own=liveShop().own, picks=v.suggestions=[];
      for(const key of new Set([...Object.keys(own),'ovchat.glass','album.cream','flg.stitch','ovnick.init','tl.stamp','cap.hand'])){
        const [cat,id]=split(key);
        if((picks.length>=2&&own[key])||!places[cat]||id==='base'||X.hide[cat]||X.hideIt[key]||!X.item(cat,id))continue;
        const i=entry(key);
        if(!i||i.target||i.blocked||i.wear||(!i.own&&i.due>300))continue;
        if(i.own&&picks.length>=2)continue;
        picks.push(i);
        if(picks.length===3)break;
      }
    }
  }
  function model(){
    const s=liveShop(), d=data(), wishes=Object.keys(s.wish||{}).filter(k=>s.wish[k]&&valid(k));
    const worn=wornKeys(s).map(entry).filter(Boolean), overrides=worn.filter(i=>i.slot>=0);
    const currentSet=entry('ovset.'+(s.eq.ovset||'base'))||entry('ovset.base');
    const returnsToSet=i=>currentSet.id!=='base'&&(currentSet.six?slots:classicSlots).includes(i.cat);
    const ribbon=worn.find(i=>i.cat==='goal'&&goalFirst());
    if(ribbon){
      const ix=overrides.findIndex(i=>i.cat==='ovgoal');
      const top={...ribbon,cat:'ovgoal',slot:slots.indexOf('ovgoal'),goalFirst:true};
      if(ix<0)overrides.push(top);else overrides[ix]=top;
    }
    const v={...ui,options:'',scope:B.shared()?'모든 커리어':'이번 커리어',team:d.club||'우리 팀',season:String(d.season||''),wallet:X.wallet()/X.CUR.per,
      wishCount:wishes.length,worn,overrides,currentSet,tabs:[],items:[],groups:[],undo:!!undoState,confirm:pending,selected:null};
    if(v.view==='home')homeView(v,wishes);
    if(v.view==='mine'){
      v.tabs=[['on','입는 중'],['owned','보유 상품'],['looks','저장한 룩'],['titles','칭호'],['dex','도감']].map(([id,name])=>({id,name}));
      if(v.tab==='owned')listing(v);
      else if(v.tab!=='on'&&extras())v.custom=extras().custom(v.tab);
      else {
        const groups={};
        worn.forEach(i=>{
          const g=i.slot>=0?'tv':i.group;
          (groups[g]||(groups[g]={id:g,name:areaNames[g],items:[]})).items.push(i);
        });
        v.groups=Object.values(groups);
        v.selected=worn.find(i=>i.key===ui.selected)||worn.find(i=>i.slot>=0)||worn[0];
        if(v.selected)v.after=v.selected.cat==='ovgoal'&&ribbon?ribbon:
          returnsToSet(v.selected)?currentSet:entry(v.selected.cat+'.base');
      }
    }
    if(v.view==='list')listing(v);
    if(v.view==='custom')v.custom=v.group==='away'
      ?Y.mods.awayticket.view(d,s,awayCareer(),v,X.noPay()):ledgerView(s);
    if(v.view==='detail'){
      const i=v.selected=entry(ui.selected);
      if(!i){nav('home');return model();}
      if(v.confirm?.pace&&(i.own||i.key!==v.confirm.pace||!(i.due>0)))v.confirm=pending=null;
      const actual=worn.find(w=>w.cat===i.cat&&(multiple(i.cat)?w.id===i.id:true));
      v.currentItem=(i.six&&overrides.find(w=>w.slot===ui.slot))||(i.cat==='ovgoal'&&ribbon)||actual||(returnsToSet(i)?currentSet:entry(i.cat+'.base'))||i;
      i.extra=(extras()?extras().extra(i):'')+(feature.controls?feature.controls(i):'');
      i.refundable=i.own&&!!refundInfo(i.key);
    }
    return v;
  }


  let root, ui, pending, undoState, quit, priorFocus, stopDemo, awaiting=false, painting=false, scopeKey, seenDay;
  const cmd=(op,val,name)=>'<button type="button" class="ys2-btn" data-do="'+op+'" data-val="'+esc(val)+'">'+esc(name)+'</button>';
  function forgetUndo(){undoState=null;}
  function quietDemo(){if(typeof stopDemo==='function')stopDemo(); stopDemo=null;}
  function notify(msg){if(ui)ui.notice=msg;draw();}
  function nav(group){
    pending=null;quietDemo();
    ui={view:group==='mine'||group==='home'?group:group==='ledger'?'custom':'list',group,
      selected:'',slot:0,current:false,tab:group==='tv'?'six':group==='mine'?'on':'all',
      limit:12,q:'',filter:'all',sort:'type',menu:false,expanded:false,notice:''};
  }
  function detail(k){
    const i=entry(k);
    if(!i){
      if(/^(htb|opn|cer|nxc|scb)\./.test(k)&&!Y.mods.shop10){
        const target=ui;
        Y.loadMod('shop10',()=>{if(root&&target===ui&&X.isOpen()&&Y.mods.shop10){detail(k);draw();}});
      }
      ui.notice='상품 정보를 읽지 못했어요. 목록에서 다시 선택해 주세요.';return;
    }
    if(ui.view!=='detail')ui.back={...ui,scroll:root.querySelector('.ys2-grid')?.scrollTop||0};
    Object.assign(ui,{view:'detail',selected:k,slot:Math.max(0,i.slot),current:false,menu:false});
  }
  function back(){
    if(pending?.pace){
      pending=null;draw();
      root.querySelector('[data-do="pace"]')?.focus({preventScroll:true});
      return;
    }
    if(pending)pending=null;
    else if(ui.menu)ui.menu=false;
    else if(ui.back)ui=ui.back;
    else if(ui.view!=='home')nav('home');
    else return quit();
    draw();
  }
  const awayCareer=()=>B.canon(data().career||data().club||'');
  function openAway(){
    const target=ui;
    Y.loadMod('awayticket',()=>{
      if(!root||ui!==target||pending||!X.isOpen())return;
      Y.mods.awayticket.load();
      nav('away');ui.view='custom';draw();
      root.querySelector('[data-do=away-home]')?.focus({preventScroll:true});
    },()=>{if(ui===target)notify('기념표를 불러오지 못했어요. 잠시 후 다시 열어 주세요.');});
  }
  function awayOrder(key){
    const a=Y.mods.awayticket, wallet=liveShop(), stamp=JSON.stringify(ledgerStamp(wallet));
    const game=a.games(data(),wallet,awayCareer()).find(g=>a.id(g)===key);
    if(!game||wallet.x3?.away?.[key]||X.noPay()||X.wallet()<a.price*X.CUR.per)return draw();
    ui.awayId=key;
    pending={title:'원정 승리 기념표를 만들까요?',button:fmt(a.price)+'로 만들기',
      html:'<p>'+game.date+' · '+esc(game.opp)+' 원정 · '+game.gf+' – '+game.ga+
        (game.penWin?' 승부차기 승':' 승')+'</p><p>제작 뒤 '+fmt(X.wallet()/X.CUR.per-a.price)+'가 남아요. 만든 표는 환불할 수 없어요.</p>',
      done:'기념표를 남겼어요. 다시 볼 때는 코인이 들지 않아요.',
      run:()=>!X.noPay()&&tx(s=>stamp===JSON.stringify(ledgerStamp(s))&&a.buy(s,data(),awayCareer(),game,X.CUR.per),false)};
    draw();
  }
  function ledgerView(s){
    // Amounts come from this wallet alone. Individual records overlap with totals
    // and may expire. Never reconstruct the balance from them or from FM popups.
    const money=n=>fmt((+n||0)/X.CUR.per);
    const date=at=>at>0&&Number.isFinite(+new Date(+at))?new Date(+at).toLocaleDateString('ko-KR'):'날짜 미기록';
    const list=a=>Array.isArray(a)?a.filter(Boolean):[];
    const note=t=>'<div class="ysl-note">'+esc(t)+'</div>';
    const fold=(label,body)=>body?'<details><summary>'+esc(label)+'</summary>'+body+'</details>':'';
    const rows=(a,render,n=3)=>a.slice(0,n).map(render).join('')+
      (a.length>n?fold('나머지 '+(a.length-n)+'건 보기',a.slice(n).map(render).join('')):'');
    const line=(title,value,sub='',action='')=>'<div class="ysl-row"><div>'+title+(sub?note(sub):'')+'</div>'+
      (value==null?'':'<b class="'+(value<0?'ysl-cost':'ys2-mint')+'">'+(value>0?'+':value<0?'−':'')+money(Math.abs(value))+'</b>')+action+'</div>';
    const logs=list(s.log), matches=logs.filter(r=>!r.pot), last=s.last;
    const settled=matches.find(r=>!r.fix&&!r.qr);
    const avgCount=matches.filter(r=>!r.qr).slice(0,10).length;
    function match(r){
      const label=[r.opp,r.sc].filter(Boolean).join(' ')||'경기 정산';
      const parts=[r.day,r.comp|| (r.fix?'정산 보충':r.qr?'즉결':'')].filter(Boolean);
      // Only the last quiet settlement retains the amount actually shown in chat.
      if(!r.fix&&!r.qr){
        const same=last&&r===settled&&r.day===String(last.id||'').slice(0,10)&&
          r.opp===last.opp&&r.sc===last.sc&&r.total===last.pa;
        if(same&&Number.isFinite(last.dqs)&&last.dqs>=0&&last.dqs<=r.total){
          parts.push('채팅 후원 '+money(last.dqs)+' 포함', '추가 지급 '+money(r.total-last.dqs));
        }else if(r.don>0&&r.don+r.settle===r.total){
          parts.push('즉시 후원 '+money(r.don)+' 포함','추가 지급 '+money(r.settle));
        }else if(X.quiet)parts.push('후원 상세 미기록');
      }
      return line(esc(label),r.total,parts.join(' · '));
    }
    const sources=[['상점 선물',s.gift],['업적 보상',s.ach?.paid],['승부 예측 · YagoBet 적중 이익',s.ybE],
      ...Object.entries(s.xtra||{})].filter(([,raw])=>raw>0).map(([k,raw])=>line(esc(k),raw)).join('');
    const bonuses=logs.filter(r=>r.pot).map(r=>line(esc(r.comp||'시즌 보상 지급'),r.total,r.day)).join('');
    const receipts=Object.entries(s.paid||{}).filter(([,p])=>p?.[0]>0)
      .map(([key,p])=>({key,pr:p[0],at:p[1],bundle:p[2]}))
      .concat(list(s.x3?.log).filter(r=>r.pr>0).map(r=>({nm:r.nm,pr:r.pr,at:r.at}))).sort((a,b)=>b.at-a.at);
    function receipt({key,pr,at,nm,bundle}){
      const i=key&&entry(key), r=i&&refundInfo(key);
      const title=i?cmd('detail',key,i.name):esc(nm||(key&&X.item(...split(key))?.[1])||key||'구매');
      const kind=i?(bundle?'코디 구성품':i.kind):key&&town(split(key)[0])?'마을 상점':'사용 내역';
      return line(title,-pr,date(at)+' · '+kind,r?.left?cmd('refund',key,'환불 조건 보기'):'');
    }
    function refundRow(r){
      const name=r.why||(r.k==='retire'?'단종 반환':entry(r.k)?.name||r.key||r.k||'상품 환불');
      return line(esc(name),r.v,date(r.at)+(r.n>1?' · '+r.n+'개':''));
    }
    // Show net results separately. Returning the original stake isn't income.
    function betRow(b){
      const stake=+b.amt||0, hit=b.pick===b.res;
      const win=hit&&b.odds>=1?(b.q?Math.round(stake*(b.odds-1)/1000)*1000:Math.round(stake*b.odds/1000)*1000-stake):null;
      return line(esc((b.opp||'승부 예측')+' · '+(hit?'적중':'실패')),hit?win:-stake,(b.day||'날짜 미기록')+' · 참가 '+money(stake));
    }
    function slipRow(t){
      const result={w:'적중',l:'실패',x:'취소',v:'무효',c:'중도 정산'}[t.res]||'정산 대기';
      const cost=t.free?0:t.res==='l'?t.amt:t.res==='c'?Math.max(0,t.amt-(t.co||0)):0;
      const day=String(t.id||'').replace(/^pre\|/,'').slice(0,10);
      return line(esc('YagoBet '+(t.n||t.legs?.length||1)+'경기 · '+result),t.res?(t.win||0)-cost:null,
        day+' · '+(t.free?'무료 참가':'참가 '+money(t.amt)));
    }
    const slips=list(s.ttLog), current=s.toto;
    if(current&&!slips.some(t=>String(t.id)===String(current.id)&&(t.at||0)===(current.at||0)))slips.unshift(current);
    const pendingBet=s.bet?.amt>0?line('승부 예측 · 정산 대기',null,'참가 '+money(s.bet.amt)):'';
    const bets=pendingBet+rows(list(s.betLog).filter(t=>t.amt>0),betRow)+rows(slips,slipRow);
    const target=Object.keys(s.wish||{}).filter(k=>s.wish[k]&&valid(k)).map(entry).find(i=>i&&!i.own&&!i.blocked)||
      allKeys().reduce((best,k)=>{
        if(best&&!partFamily(k)&&!k.startsWith('set.')&&price(k)>=best.due)return best;
        const i=entry(k);
        return i&&!i.own&&!i.blocked&&(!best||i.due<best.due)?i:best;
      },null);
    const goal=target?'<div>'+(target.wish?'찜 목표':'가까운 목표')+' · '+fmt(target.due)+'</div>'+
      cmd('detail',target.key,target.name)+note(target.need?fmt(target.need)+' 부족'+(target.matches?' · 약 '+target.matches+'경기':''):'지금 구매 가능'):
      '찜한 상품'+note('구매 가능한 찜 목표가 없어요.')+cmd('go','wish','찜 목록');
    const left=Math.max(0,3-(s.rfd?.sea===ledgerSeason()?+s.rfd.n||0:0));
    return '<section class="ysl"><div class="ysl-head"><h2>Y코인 장부</h2>'+note('이 기기의 기록만 표시해요.')+
      (X.noPay()?note('읽기 전용') : cmd('scope','',B.shared()?'모든 커리어 · 전환':'이번 커리어 · 전환')+cmd('sound','',s.snd===false?'효과음 켜기':'효과음 끄기'))+'</div>'+
      '<div class="ysl-cards"><div class="ys2-panel"><div>지금 사용 가능</div><strong class="ys2-gold">'+money(X.wallet())+'</strong>'+
      note('번 코인 '+money(s.earned)+' · 쓴 코인 '+money(s.spent))+'</div>'+
      '<div class="ys2-panel sh-inc-a"><div>이번 시즌 지급 대기</div><strong>'+money(Z.potDue())+'</strong>'+
      note('카드 보상 포함 · 잔액과 찜 계산에서 제외')+'</div><div class="ys2-panel">'+goal+'</div></div>'+
      '<div class="ysl-cols"><section class="ys2-panel"><h3>번 곳</h3><h4>경기 정산</h4>'+
      note((avgCount<3?'초기 추정':'최근 정산 '+avgCount+'경기 기준')+' · 경기당 '+fmt(Math.round(X.perMatch()/X.CUR.per)))+
      (rows(matches,match)||note('아직 정산한 경기가 없어요.'))+
      '<h4>보상과 선물 · 남은 기록</h4>'+(sources||note('저장된 보상 기록이 없어요.'))+
      (bonuses?'<h4>시즌 보상 지급</h4>'+bonuses:'')+
      fold('승부 예측 · YagoBet 손익',bets&&note('원금 반환을 뺀 손익이에요. 적중 이익과 중복해서 더하지 않아요.')+bets)+
      '</section><section class="ys2-panel"><h3>쓴 곳</h3><h4>구매 내역</h4>'+note('영수증과 사용 기록 · 실제 구매일 기준')+
      (rows(receipts,receipt,5)||note('아직 구매 기록이 없어요.'))+
      '<h4>환불과 반환</h4>'+note('자진 환불은 산 값의 절반 · 이번 시즌 '+left+'회 남음')+
      (rows(list(s.rlog),refundRow)||note('아직 돌려받은 내역이 없어요.'))+
      '<div class="ysl-links">'+cmd('go','all','상품 보기')+cmd('go','wish','찜한 상품')+
      (document.querySelector('[data-pt="coins"]')?cmd('town','','마을 상점'):'')+'</div></section></div>'+
      note('일부 내역만 남아 있어요. 환불과 원금 반환은 지출에서 먼저 빠지므로 목록의 합계가 지갑과 다를 수 있어요.')+'</section>';
  }
  function purchaseTerms(q,item){
    let r, bundled;
    if(q){
      // Simulate only the receipts, including linked parts. Never equip or store the draft.
      const s=liveShop(), draft={...s,own:{...s.own},paid:{...s.paid},shop2Links:{...s.shop2Links},wish:null};
      recordPurchase(draft,q,Math.round(q.due*X.CUR.per));
      const group=partFamily(q.key);
      bundled=group&&draft.own[group];
      for(const key of bundled?[group]:q.keys){
        r=ledgerRefund(draft,key);
        if(r)break;
      }
    }
    if(!r)return {refund:'환불 불가 · '+(X.secret(item.cat,item.id)?'비밀 상품은 ':'')+fmt(item.due)+'를 돌려받을 수 없어요.'};
    const scope=bundled?'세트와 차감한 단품은 함께 환불해요. ':q.all?'이번에 함께 산 구성품만 묶어서 환불해요. ':'';
    return {refund:r.left?'환불 시 '+fmt(r.amount)+' · 이번 시즌 '+r.left+'회 남음':'이번 시즌 환불 불가 · 0회 남음',
      help:scope+'산 값의 절반을 돌려받아요. 시즌당 3회까지 가능해요.'};
  }
  function startBuy(key){
    prefs=displayPrefs();
    const orig=entry(key), use=orig?.cat==='use';
    if(orig?.target&&ui.view!=='detail'){detail(key);return draw();}
    if(!orig?.canBuy)return notify(orig?.blocked||'상품 가격과 보유 여부를 다시 확인해 주세요.');
    const q=use?null:quote(key), item=use?orig:entry(q.key);
    const linked=q?.all||q?.linked||[];
    const html=linked.length?'<p>'+esc((q.all?'구성품　':'함께 묶을 단품　')+linked.map(k=>entry(k)?.name+(q.all&&!q.keys.includes(k)?' (보유)':'')).join(' · '))+'</p>':'';
    pending={item,subtitle:item.six&&q.linked.length?'6종 중 '+q.linked.length+'개 보유':'',html:html+(extras()?.confirm(item)||''),button:use?'구매하고 사용':'구매하고 입기',
      message:use?'':item.six?'입은 단품은 그대로 두고 나머지 칸에 적용해요.':'구매하면 바로 입어요.',
      ...purchaseTerms(q,item),
      run:()=>use?extras()?.consume(item):buy(q,(s,k)=>{detach(s);return !extras()||extras().mutate(s,k);})};
    draw();
  }
  // Use the same list for the preview and the final, revalidated transaction.
  function refundClear(s,key,r){
    const clear=r.keys.slice();
    if(partFamily(key)===key){
      // Derived rights disappear with the set. Exclude independent purchases and gifts.
      const id=split(key)[1];
      B.slots.concat('ovset').forEach(c=>{
        const k=c+'.'+id;
        if(!s.own[k]&&!clear.includes(k))clear.push(k);
      });
    }
    return clear;
  }
  function refundPreview(s,key,r){
    const clear=refundClear(s,key,r);
    const name=k=>entry(k)?.name||k;
    const outfit=s.paid?.[key]?.[2];
    const related=partFamily(key)?B.slots.map(c=>c+'.'+split(key)[1]):outfit?outfitKeys(outfit):[];
    const retained=related.filter(k=>!clear.includes(k)&&ledgerOwn(s,k)).map(k=>{
      const value=receiptValue(s,k);
      return name(k)+(value===null?' (별도 보유)':value?' (별도 구매)':' (선물·무료)');
    });
    const affected=eq=>clear.filter(k=>{
      const [cat,id]=split(k);
      return eq?.[cat]===id;
    }).map(name);
    const looks=Object.entries(s.looks?.L||{}).flatMap(([id,look])=>{
      const removed=affected(look?.eq);
      const label=({n:'평소',b:'빅매치',a:'원정'})[id]||id;
      return removed.length?[label+' · '+removed.join(', ')]:[];
    });
    const row=(label,items)=>'<div><dt>'+label+'</dt><dd>'+esc(items.join(' · ')||'없음')+'</dd></div>';
    return '<dl class="ys2-refund">'+row('환불 상품',r.keys.map(name))+
      row('현재 장착 해제',clear.filter(k=>active(s,k)).map(name))+
      row('저장한 룩에서 해제',looks)+(related.length?row('계속 보유하는 단품',retained):'')+'</dl>'+
      '<p>환불 상품과 그에 딸린 사용권이 사라져요. 저장한 룩에서는 해당 상품만 빠져요.</p>';
  }
  function askRefund(k){
    if(X.noBuy()||data().archive)return notify('읽기 전용이에요.');
    const r=refundInfo(k);
    if(!r||!r.left)return notify('이번 시즌 환불 가능 횟수를 확인해 주세요.');
    pending={title:'환불 확인',button:'환불하기',html:refundPreview(liveShop(),k,r)+
      '<p>산 값의 절반인 <strong class="ys2-mint">'+fmt(r.amount)+'</strong>를 돌려받아요.</p>'+
      '<p>이번 시즌 남은 횟수　'+r.left+'회</p>',run:()=>refund(k,r.token)};
    draw();
  }
  function accept(){
    const c=pending;if(!c)return;
    pending=null;
    let ok=false;
    try{ok=c.run();}catch(_){ok=false;}
    if(ok&&!c.keepUndo)forgetUndo();
    if(ok&&c.switchWallet)ui.arrival=firstWear.open();
    notify(ok?c.done||'저장했어요':'저장하지 못했어요. Y코인 잔액과 보유 상품을 확인해 주세요.');
  }
  function shopPlan(active) {
    const FC_KEY = B.key(), fcCanon = B.canon, POT_K = B.potK;
    var bad = { error: '지갑 합계가 맞지 않아요. 각 커리어의 장부를 확인해 주세요.' };
    try {
      if (!FC_KEY || !active || localStorage.getItem('yagobi.shopall') !== null) return bad;
      var me = fcCanon(FC_KEY.slice(15)), wallets = new Map([[me, active]]), originals = new Set([me]);
      var activity = s => (s.earned || 0) + (s.spent || 0);
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf('yagobi.fanclub.')) continue;
        var c = fcCanon(k.slice(15)), s = JSON.parse(localStorage.getItem(k)).shop;
        if (!s) continue;
        if (k === FC_KEY && ['rev','earned','spent','gift','pot','potPaid','bet','toto','ybB','ybN','ybS6','ybFx','ttFree','grants'].some(p => JSON.stringify(s[p] ?? {}) !== JSON.stringify(active[p] ?? {}))) return bad;
        if (originals.has(c)) continue;
        if (c === k.slice(15)) originals.add(c);
        if (originals.has(c) || !wallets.has(c) || activity(s) > activity(wallets.get(c))) wallets.set(c, s);
      }
      // Folding sets and renumbering cards must never touch the live wallets during preview.
      var stamp = JSON.stringify([...wallets]), list = JSON.parse(stamp), rows = [], cash = 0, due = Object.create(null), maps = {}, pending = 0;
      var valid = n => Number.isSafeInteger(n) && n >= 0, bonus = n => Math.round(n * POT_K / 1000) * 1000;
      for (var [name, w] of list) {
        // Single-slot tickets cannot be moved to a different career. Keyed tickets keep their owner.
        if (!w || typeof w !== 'object' || Array.isArray(w)) return bad;
        if (w.bet || w.toto && !w.toto.done) return { error: name.split('|')[0] + '에 미결표가 있어요. 정산 후 다시 합쳐 주세요.' };
        var open = 0;
        for (var p of ['ybB','ybN','ybS6','ybFx','ttFree']) {
          if (!w[p] || p === 'ttFree' && typeof w[p] === 'string') continue;
          var map = maps[p] || (maps[p] = Object.create(null));
          if (typeof w[p] !== 'object' || w[p].legs || w[p].side) return bad;
          for (var [id, slip] of Object.entries(w[p])) {
            if (!slip) continue;
            if (id in map && JSON.stringify(map[id]) !== JSON.stringify(slip)) return { error: '커리어별 예측 기록이 달라요. 미결표와 무료권을 확인해 주세요.' };
            if (id in map) continue;
            map[id] = slip;
            if (p === 'ybN' || p === 'ybB' && !slip.done) open++;
            if (p === 'ybS6') open += Object.values(slip).filter(t => t && !t.done).length;
          }
        }
        pending += open;
        if (![w.earned ?? 0, w.spent ?? 0, w.gift ?? 0].every(valid) || (w.spent || 0) > (w.earned || 0)) return bad;
        cash += (w.earned || 0) - (w.spent || 0);
        var parts = [];
        for (var season of new Set(Object.keys(w.pot || {}).concat(Object.keys(w.potPaid || {})))) {
          var gross = w.pot?.[season] ?? 0, paid = w.potPaid?.[season] ?? 0;
          if (!valid(gross) || !valid(paid) || paid > gross || season in Object.prototype) return bad;
          var left = bonus(gross - paid);
          due[season] = (due[season] || 0) + left;
          if (left) parts.push(season + ' ' + fmt(left / X.CUR.per));
        }
        rows.push(name.split('|')[0] + ' · ' + (parts.join(' / ') || '0 Y') + ' · 미결표 ' + open + '장');
      }
      var G = Object.assign(B.merge(list.map(x => x[1])), maps);
      // Each ticket already includes the career. Keep every album on first wallet consolidation.
      for (const [,w] of list) if (w.x3?.away || w.x3?.t8 || w.x3?.r2) {
        const x=G.x3||(G.x3={});
        if (w.x3.away) x.away={...x.away,...w.x3.away};
        if (w.x3.t8) x.t8={...x.t8,...w.x3.t8};
        if (w.x3.r2) x.r2={...x.r2,...w.x3.r2};
      }
      G.eq = list[0][1].eq || {}; G.snd = list[0][1].snd !== false;
      if (![G.earned,G.spent,G.gift,cash].every(valid) || cash !== G.earned - G.spent) return bad;
      for (var key of Object.keys(due)) {
        var done = G.potPaid[key] || 0;
        // Rounding two jars together may change a displayed Y. Keep the sum promised by the original wallets.
        if (bonus((G.pot[key] || 0) - done) !== due[key]) G.pot[key] = done + due[key] / POT_K;
        if (!valid(G.pot[key] || 0) || !valid(done) || bonus((G.pot[key] || 0) - done) !== due[key]) return bad;
      }
      return { stamp: stamp, wallet: G, rows: rows, pending: pending };
    } catch (e) { return bad; }
  }
  // Commit the scope last. Never overwrite another window's newer value on rollback.
  function saveWallet(key,club,next,all){
    const done=[];
    function write(k,v){
      const old=localStorage.getItem(k);
      localStorage.setItem(k,v);
      done.push([k,old,v]);
    }
    try{
      // Switching back to an existing shared wallet must not repay an unfinished reward.
      if(all&&club.shop?.grants)next.grants={...club.shop.grants,...next.grants};
      next.rev=Date.now();
      write(key,JSON.stringify({...club,shop:all?undefined:next}));
      if(all)write('yagobi.shopall',JSON.stringify(next));
      write('yagobi.shopmode',all?'all':'save');
      return true;
    }catch(_){
      for(const [k,old,v] of done.reverse()){
        try{
          if(localStorage.getItem(k)!==v)continue;
          if(old==null)localStorage.removeItem(k);else localStorage.setItem(k,old);
        }catch(_){}
      }
      return false;
    }
  }
  function switchMode(){
    if(X.noBuy()||data().archive)return notify('읽기 전용이에요.');
    const shared=B.shared();
    function read(){
      const current=liveShop(), target=shared?current:Y.loadJson('yagobi.shopall',null);
      const plan=target?null:shopPlan(current);
      if(plan?.error)return plan;
      const stamp=JSON.stringify([ledgerStamp(current),plan?plan.stamp:[current,target]]);
      return {current,other:target||plan.wallet,plan,stamp};
    }
    const {current,other,plan,stamp,error}=read();
    if(error)return notify(error);
    const own=s=>Object.keys(s?.own||{}).filter(k=>s.own[k]).sort();
    const wear=s=>s?wornKeys(s).sort():[];
    const wallet=s=>fmt(Math.max(0,(s.earned||0)-(s.spent||0))/X.CUR.per);
    const both=!plan&&!shared?own(current).filter(k=>other.own?.[k]):[];
    const only=!plan&&!shared?own(current).filter(k=>!other.own?.[k]):[];
    const changes=(a,b)=>{
      const kept=new Set(wear(b));
      return wear(a).filter(k=>!kept.has(k)).join(' · ')||'없음';
    };
    const local='이번 커리어', all='모든 커리어';
    const row=(k,a,b)=>'<tr><th scope="row">'+esc(k)+'</th><td>'+esc(a)+'</td><td>'+esc(b)+'</td></tr>';
    pending={switchWallet:true,title:'사용 범위를 바꿀까요?',button:'전환하기',
      html:'<p>'+(shared?'지금 쓰는 통합 지갑을 이번 커리어에 복사해요. 기존 통합 지갑도 남아요.':
        !plan?'기존 통합 지갑으로 전환해요. 이번 커리어의 코인과 상품은 추가로 합쳐지지 않아요.':
        '통합 지갑은 아직 없어요. 처음 전환할 때 이 기기의 커리어별 지갑을 합치고 지금 장착한 구성을 유지해요.')+'</p>'+
        (plan?'<details class="ysl-ids" open><summary>시즌 보너스 지급 대기 · 미결표 '+plan.pending+'장</summary>'+plan.rows.map(esc).join('<br>')+'</details>':'')+
        (!shared?'<p class="ys2-gold">다시 분리하면 통합 지갑이 복사돼요. 지금의 개별 지갑은 복원되지 않아요.</p>':'')+
        (only.length?'<details class="ysl-ids" open><summary>전환하면 빠지는 보유 ID · '+only.length+'개</summary>'+esc(only.join(' · '))+'</details>':'')+
        '<table class="ysl-compare"><thead><tr><th>구분</th><th>현재 · '+(shared?all:local)+'</th><th>전환 후 · '+(shared?local:all)+'</th></tr></thead><tbody>'+
        row('사용 가능',wallet(current),wallet(other))+
        row('보유 ID',own(current).length+'개',own(other).length+'개')+
        row('장착 차이',changes(current,other),changes(other,current))+'</tbody></table>'+
        (!plan&&!shared?'<details class="ysl-ids"><summary>중복 보유 ID · '+both.length+'개</summary>'+esc(both.join(' · ')||'없음')+'</details>':''),
      run:()=>{
        if(X.noPay()||data().archive||B.shared()!==shared||!B.sync())return false;
        const fresh=read();
        if(fresh.stamp!==stamp||!B.mode(!shared,saveWallet,fresh.other))return false;
        scopeKey=B.key();B.sync();return true;
      }};
    draw();
  }
  function mount(key,close){
    if(!X.isOpen()||X.ov)return;
    const s=B.sync();
    if(!s)return close();
    if(scopeKey!==B.key()){forgetUndo();extras()?.close();}
    scopeKey=B.key();seenDay=ledgerDay();quit=close;
    if(!root){
      try{X.apply();}catch(e){}   // shop-apply-v1 (Fable FIX-1): worn looks reach <body> on open, as the old shOpen did
      priorFocus=document.activeElement;
      root=document.createElement('div');root.id='ys2';root.setAttribute('role','dialog');
      root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Y코인 상점');
      document.body.appendChild(root);
      for(const type of ['click','input','change','compositionend'])root.addEventListener(type,dispatch);
      window.addEventListener('keydown',keyboard,true);
    }
    prefs=displayPrefs();
    const notice=firstWear.open();
    const k=String(key||'').replace(':','.'),[cat]=split(k);
    if(town(cat)){
      const townLink=document.querySelector('[data-pt="coins"]');
      if(townLink){quit();townLink.click();return;}
      nav('home');ui.notice='마을 장식과 직조는 마을 상점에서 골라요.';
    } else if(k&&k.includes('.')){
      nav(places[cat]?.[0]||'all');
      if(ui.group==='tv')ui.tab=section(k);
      detail(k);
    } else nav(cat==='sea'?'calendar':areaNames[cat]?cat:places[cat]?.[0]||'home');
    ui.arrival=notice;
    if(k==='wallet-switch')return switchMode();
    draw();
    root.querySelector('[data-do="close"]')?.focus({preventScroll:true});
  }
  function unmount(){
    quietDemo();extras()?.close();forgetUndo();pending=null;
    window.removeEventListener('keydown',keyboard,true);
    artSize.disconnect();
    root?.remove();root=null;ui=null;
    if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});
    priorFocus=null;
    try{X.apply();}catch(e){}   // shop-apply-v1: and on close (committed wear only; try-on lives in its own copy)
    firstWear.arm();
  }
  // Keep miniature diagrams legible at both shop widths. Omit micro-detail
  // when the full label can only fit in the large preview.
  const artSize=new ResizeObserver(entries=>{
    const updates=[];
    for(const {target:svg} of entries){
      if(!svg.isConnected)continue;
      for(const el of svg.querySelectorAll('text')){
        const m=el.getScreenCTM();
        if(!m)continue;
        const scale=Math.hypot(m.a,m.b), px=Number(el.getAttribute('font-size'))*scale;
        updates.push([el,px,scale]);
      }
    }
    for(const [el,px,scale] of updates){
      el.style.display=px<8?'none':'';
      el.style.fontSize=px>=8&&px<13.1?(13.1/scale)+'px':'';
    }
  });
  function draw(){
    if(!root||!X.isOpen()||X.ov||painting)return;
    painting=true;
    try{
      prefs=displayPrefs();
      const v=model(), focus=document.activeElement, op=focus?.dataset?.do, val=focus?.dataset?.val;
      const grid=root.querySelector('.ys2-grid'), scroll=grid?.scrollTop||ui.scroll||0;
      const old=root.querySelector('.ys2-crumbs')&&root.querySelector('.ys2-scroll')?.scrollTop;
      const prev=!!root.querySelector('.ys2-veil');
      artSize.disconnect();
      root.innerHTML=page(v);
      const door=root.querySelector('[data-t8-shop]');
      if(door)Y.loadMod('top8',()=>{if(door.isConnected)Y.mods.top8.door(door,['pair','stitch','duo']);});
      // A first visit can finish drawing before the shared popup module is ready.
      if (v.view==='home') {
        if (Y.charts?.popup) Y.charts.popup(root,v);
        else root._pp6Home={home:v.home,wishCount:v.wishCount,overrides:v.overrides};
      } else root._pp6Home=null;
      for(const svg of root.querySelectorAll('.s2a-art > svg'))artSize.observe(svg);
      if(v.view==='custom'&&S.eq('jar'))firstWear.jar(root.querySelector('.sh-inc-a'));
      const next=root.querySelector('.ys2-grid');
      if(next){
        next.scrollTop=scroll;
        if(v.more)next.addEventListener('scroll',()=>{
          if(root?.contains(next)&&next.scrollHeight-next.scrollTop-next.clientHeight<90){
            ui.limit+=12;draw();
          }
        },{passive:true});
      }
      if(old&&root.querySelector('.ys2-crumbs'))root.querySelector('.ys2-scroll').scrollTop=old;
      if(pending?.pace&&!prev)root.querySelector('.ys2-pace [data-do=cancel]')?.focus({preventScroll:true});
      else if(pending&&!prev)root.querySelector('.ys2-actions [data-do=cancel]')?.focus({preventScroll:true});
      else if(op)Array.from(root.querySelectorAll('[data-do]')).find(n=>n.dataset.do===op&&n.dataset.val===val)?.focus({preventScroll:true});
      const i=v.selected;
      if(!awaiting&&!Y.shopImg&&i&&(/^(dth|ltb)$/.test(i.cat)||i.cat==='ovset'&&!i.six)){
        awaiting=true;Y.loadMod('shopimg',()=>{if(root&&Y.shopImg)draw();},()=>{awaiting=false;});
      }
    }finally{painting=false;}
  }
  function dispatch(e){
    const t=e.target.closest('[data-do],[data-search]');
    if(!t||!root.contains(t)||e.isComposing)return;
    if(scopeKey!==B.key()||seenDay!==ledgerDay()){mount('',quit);return notify('장부가 바뀌어 홈으로 돌아왔어요.');}
    if(t.hasAttribute('data-search')){
      if(e.type==='input'||e.type==='compositionend'){
        const cursor=t.selectionStart,value=t.value,local=ui.local;
        if(ui.view!=='list'||ui.collection){nav('all');ui.local=local;}
        ui.q=value;ui.selected='';ui.limit=12;ui.notice='';draw();
        const field=root.querySelector('[data-search]');field.focus();field.setSelectionRange(cursor,cursor);
      }
      return;
    }
    const op=t.dataset.do,k=t.tagName==='SELECT'?t.value:t.dataset.val;
    if(op==='generic')return;
    if(op.startsWith('sp-'))return extras()?.handle(op,t.dataset.val,t,e);
    if(e.type!==(t.tagName==='SELECT'?'change':'click'))return;
    e.preventDefault();e.stopPropagation();
    if(pending?.pace){
      if(op==='cancel')return back();
      if(op==='pace-mode'&&['0','1','2'].includes(k)){pending.mode=+k;draw();}
      return;
    }
    if(pending&&op!=='cancel'&&op!=='accept')return;
    ui.arrival=ui.notice='';const stopping=op==='listen'&&stopDemo;quietDemo();if(stopping)return draw();
    if(op==='close')return quit();
    if(op==='away')return openAway();
    if(op==='away-home')return back();
    if(op==='away-make'&&ui.group==='away')return awayOrder(k);
    if(op==='away-pick')ui.awayId=k;
    else if(op==='away-look'||op==='away-list')ui.awayLook=op==='away-look';
    else if(op==='go')nav(k);
    else if(op==='back')return back();
    else if(op==='menu')ui.menu=!ui.menu;
    else if(op==='detail')detail(k);
    else if(op==='preview')ui.selected=k;
    else if(op==='pick'){
      const i=entry(k);
      if(!i)return;
      if(i.id==='base'){
        const prior=liveShop().eq[i.cat];
        return prior&&prior!=='base'?toggle(i.cat+'.'+prior):notify('이미 기본 모습이에요.');
      }
      if(i.own)return toggle(k);
      if(ui.view==='list'&&!i.target){ui.selected=k;ui.slot=Math.max(i.slot,0);}
      else detail(k);
    }
    else if(op==='slot')ui.slot=+k;
    else if(op==='sample-player')ui.samplePlayer=k;
    else if(op==='enable')return enable(k);
    else if(op==='settings'){quit();Y.ovck?.settings();return;}
    else if(op==='dex'){nav('mine');ui.tab='dex';}
    else if(op==='collect'){nav('all');ui.collection=k;ui.extra='absent';}
    else if(op==='owned'){nav('mine');ui.tab='owned';}
    else if(op==='compare')ui.current=k==='current';
    else if(op==='pace'&&ui.view==='detail'&&k===ui.selected){
      const i=entry(k);
      if(!i||i.cat!=='big'||i.own||!(i.due>0))return;
      const artOn=readOpt('art')!=='off';
      if(artOn)Y.esCss('mga-arch1','v6-art-arch1.css');
      pending={pace:k,mode:1,artOn};
    }
    else if(op==='buy')return startBuy(k);
    else if(op==='accept')return accept();
    else if(op==='cancel')pending=null;
    else if(op==='refund')return askRefund(k);
    else if(op==='tab'){ui.tab=k;ui.filter='all';ui.extra=ui.band=ui.motion='';ui.limit=12;ui.selected='';ui.slot=0;ui.scroll=0;}
    else if(op==='more')ui.limit+=12;
    else if(op==='town'){const t=document.querySelector('[data-pt="coins"]');if(t){quit();t.click();}return;}
    else if(op==='scope')return switchMode();
    else if(op==='sound')return notify(tx(s=>{s.snd=s.snd===false;},false)?'효과음 설정을 저장했어요.':'저장하지 못했어요.');
    else if(op==='off')return feature.off?feature.off(k):B.shAllOff();
    else if(op==='undo')return feature.undo?.();
    else if(feature.controlsAction?.(op,k))return;
    else if(feature.searchAction?.(op,k))return;
    draw();
  }
  function keyboard(e){
    if(!root||e.isComposing||e.target.closest?.('#t8-stage'))return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();return back();}
    if(e.key==='/'&&!pending&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();root.querySelector('[data-search]')?.focus();}
    if(e.key==='Tab'){
      const nodes=Array.from((root.querySelector('.ys2-dialog')||root).querySelectorAll('button:enabled,input,select,summary')).filter(n=>n.getClientRects().length);
      const first=nodes[0],last=nodes[nodes.length-1];
      if(e.shiftKey?e.target===first:e.target===last){e.preventDefault();(e.shiftKey?last:first)?.focus();}
    }
    if(root.contains(e.target))e.stopPropagation();
  }
  X.shop2Tx=tx;
  S.shop2={open:mount,close:unmount,refresh:draw,quote,price,refundInfo,refund,
    off:group=>feature.off?.(group),
    preview(o){if(!root)return;const c=Object.keys(o||{})[0];if(c)detail(c==='__set'?'set.'+o[c]:c+'.'+o[c]);draw();},
    buy(c,id){const k=c+'.'+id;if(!root||!entry(k)?.canBuy)return false;startBuy(k);return false;}
  };
  Y.mods.shop2=S.shop2;


// Shop view. Events are delegated.
function page(v) {
  const paths = {home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',
    heart:'M12 21L3.5 12Q-1 5 6 3Q10 2 12 6Q14 2 18 3Q25 5 20.5 12Z',
    hanger:'M9 6A3 3 0 1 1 12 9V11L2 18V20H22V18L12 11',
    tv:'M3 4H21V17H3ZM8 21H16M12 17V21M9 8L15 11L9 14Z',
    pitch:'M2 4H22V20H2ZM12 4V20M9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12M2 9H5V15H2M22 9H19V15H22',
    chat:'M3 4H21V17H10L5 21V17H3ZM7 9H17M7 13H13',
    cards:'M7 5H21V21H7ZM3 17V2H16M11 10H17M11 14H15',
    book:'M4 3H20V21H4ZM8 3V21M12 8H16M12 12H16',
    shield:'M12 2L21 5V11Q21 18 12 22Q3 18 3 11V5ZM8 12L11 15L16 9',
    user:'M8 8A4 4 0 1 0 16 8A4 4 0 1 0 8 8M4 21Q4 15 12 15Q20 15 20 21',
    search:'M3 10A7 7 0 1 0 17 10A7 7 0 1 0 3 10M15 15L21 21',
    next:'M9 5L16 12L9 19',
    down:'M5 9L12 16L19 9',
    back:'M15 5L8 12L15 19',
    go:'M3 12H21M14 5L21 12L14 19',
    up:'M5 19L19 5M7 5H19V17',
    close:'M5 5L19 19M19 5L5 19',
    check:'M4 12L10 18L21 6',
    layers:'M12 3L22 8L12 13L2 8ZM2 12L12 17L22 12M2 16L12 21L22 16',
    ticket:'M2 5H22V10C19 10 19 14 22 14V19H2V14C5 14 5 10 2 10ZM15 5V8M15 11V13M15 16V19',
    tag:'M3 3H12L22 13L13 22L3 12ZM7 7L8 8',
    undo:'M9 4L3 10L9 16M3 10H14Q21 10 21 16V19',
    list:'M4 5H20M4 12H20M4 19H20',
    calendar:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 14H11M14 14H16',
    sound:'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 4Q26 12 19 20',
    fit:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
    sliders:'M3 7H9M13 7H21M3 17H13M17 17H21M9 5V9H13V5ZM13 15V19H17V15Z',
    eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM9 12A3 3 0 1 1 15 12A3 3 0 1 1 9 12',
    box:'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22',
    plus:'M4 12H20M12 4V20',
    clock:'M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M12 6V12L16 14'};
  const groups = {home:'상점 홈', mine:'내 옷장', wish:'찜한 상품', tv:'중계', pitch:'경기 화면',
    chat:'팬 채팅', user:'비서', book:'홈 · 기록', cards:'클럽하우스', calendar:'이번 시즌',
    ticket:'한 번 쓰기', box:'큰 목표', ledger:'코인 장부', all:'전체 상품'};
  const labels = ['득점 카드','선수 기록','정보창','골 장면','비서 자막','타 구장'];
  const symbols = ['cards','list','tv','pitch','chat','layers'];
  const six = i => i && (i.six || (i.cat === 'ovset' && /^(folio|sprint|orbit|bcast)$/.test(i.id)));
  const part = i => i && /^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)$/.test(i.cat);
  const bare = i => i ? String(i.name || '').replace(/ 세트$/,'').replace(/^(폴리오|스프린트|오비트|방송) (정보창|득점 카드|선수 기록판|골 띠|비서 자막|타 구장 득점)$/,'$1') : '기본';
  const slot = i => six(i) ? v.slot || 0 : i && i.slot >= 0 ? i.slot : 0;
  const sel = v.selected;
  const worn = v.worn || [], overs = v.overrides || [];
  const text = s => esc(String(s == null ? '' : s));
  const ico = (k,fill) => '<svg class="ys2-i" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="'+(fill?'currentColor':'none')+'" aria-hidden="true"><path d="'+(paths[k]||paths.box)+'"/></svg>';
  const button = (op,val,label,cls='',alt='',attrs='') => '<button type="button" data-do="'+op+'" data-val="'+text(val)+'" class="'+cls+'"'+
    (alt?' aria-label="'+text(alt)+'" title="'+text(alt)+'"':'')+(attrs?' '+attrs:'')+'>'+label+'</button>';
  const tog = b => 'aria-pressed="'+!!b+'"';
  const panel = (cls,html) => '<div class="ys2-panel '+cls+'">'+html+'</div>';
  const heading = (title,sub='',right='') => '<div class="ys2-title"><h2>'+text(title)+'</h2>'+(sub?'<span>'+text(sub)+'</span>':'')+right+'</div>';
  const link = (op,val,label) => button(op,val,text(label)+ico('next'),'ys2-link');
  const badge = (str,color='') => '<span class="ys2-badge '+color+'">'+text(str)+'</span>';
  const note = str => str ? '<div class="ys2-note">'+text(str)+'</div>' : '';
  const row = (title,value,cls='') => '<div class="ys2-row '+cls+'"><span>'+text(title)+'</span><strong>'+text(value)+'</strong></div>';
  const coin = '<span class="ys2-coin" aria-hidden="true">Y</span>';
  const price = i => i.own ? i.wear?'입는 중':i.included?'세트 포함':'보유' : i.due ? fmt(i.due) : '무료';
  const shortage = i => i.need>0 ? fmt(i.need)+' 부족'+(i.matches?' · 약 '+i.matches+'경기':'') : '';
  const heart = i => i.own&&!i.wish?'':button('wish',i.key,ico('heart',i.wish),'ys2-heart',i.name+(i.wish?' 찜 해제':' 찜하기'),tog(i.wish));
  const artBox = (i,type,slotNo=0,txt='') => '<div class="ys2-art ys2-'+type+'">'+art(i,type,slotNo,v)+txt+'</div>';
  const shortKind = i => ({'use.frame':'적중 티켓','use.rem':'선수 카드','use.gold':'업적 메달'})[i.key]||({album:'앨범 표지',sbst:'점수판',ovchat:'창 틀',cap:'자막'})[i.cat] || i.kind;
  const isOverride = i => part(i) && i.slot>=0;
  const kindWorn = i => i.cat==='ovchat'?'팬 채팅 창 틀':isOverride(i)?labels[i.slot]+' 단품':shortKind(i);
  const status = i => six(i) && i.wear ? (6-overs.length)+'칸 적용' : i.benefit;
  const cats = i => text(i.area || groups[i.group])+'<span class="ys2-slash">/</span>'+text(six(i)?'6종 세트':shortKind(i));
  const currentView = ['home','mine'].includes(v.view) ? v.view : v.group;
  function header() {
    const nav = (id,num) => button('go',id,ico(({mine:'hanger',wish:'heart',ledger:'list'})[id] || id)+groups[id]+
      (num?'<span>'+text(num)+'</span>':''),'ys2-navbtn','',id===currentView?'aria-current="page"':'');
    return '<div class="ys2-head"><div class="ys2-brand">'+button('go','home',coin+'Y코인 상점')+
      button('menu','',ico('list'),'ys2-narrow','분류 메뉴','aria-expanded="'+!!v.menu+'"')+'</div>'+
      '<label class="ys2-search">'+ico('search')+'<input data-search type="search" autocomplete="off" aria-label="상품명이나 적용 화면 검색" placeholder="상품명이나 적용 화면 검색" value="'+text(v.q)+'">'+(v.q?'':'<kbd>/</kbd>')+'</label>'+
      button('go','mine',ico('hanger')+'내 옷장','ys2-narrow')+
      (v.arrival?button('go','mine','<span role="status">'+text(v.arrival)+'</span>','ys2-arrival',v.arrival+' · 옷장 보기'):
        '<span class="ys2-wide">'+text(v.scope || '이번 커리어')+'</span><strong class="ys2-narrow">'+text(v.team)+'</strong>')+
      button('go','ledger',coin+fmt(v.wallet)+'<span>사용 가능</span>','ys2-wallet','코인 장부 · '+fmt(v.wallet))+
      button('close','','<span class="ys2-wide">닫기</span>'+ico('close'),'ys2-close','상점 닫기')+'</div>'+
      (v.menu?button('menu','','','ys2-shade ys2-narrow','메뉴 닫기'):'')+
      '<nav class="ys2-nav'+(v.menu?' ys2-open':'')+'" aria-label="상점 분류">'+
      '<div class="ys2-club"><strong>'+text(v.team)+'</strong><span>'+text(v.season)+'</span></div>'+
      nav('home')+nav('mine',worn.length)+nav('wish',v.wishCount)+'<hr><div class="ys2-caption">화면별 꾸미기</div>'+
      ['tv','pitch','chat','user','book','cards'].map(k=>nav(k)).join('')+'<hr>'+nav('calendar')+nav('ticket')+nav('box')+'<hr>'+nav('ledger')+'</nav>';
  }
  function itemIcon(i) {
    const k = i.cat==='ovset'?'tv':part(i)?'layers':i.cat==='album'?'book':i.group || 'box';
    return '<span class="ys2-chip ys2-c-'+k+'">'+ico(k)+'</span>';
  }
  function suggestions() {
    const picks = v.suggestions || [];
    if(!picks.length) return note('지금은 추천 상품이 없어요. 전체 상품을 둘러보세요.')+link('go','all','전체 상품 보기');
    return note(picks.some(x=>x.own)?'보유한 상품은 바로 입을 수 있어요.':'미리 입어 봐도 코인은 그대로예요.')+picks.map(x=>
      button(x.own?'pick':'detail',x.key,itemIcon(x)+'<span><b>'+text(x.name)+'</b>'+text(shortKind(x))+' · '+text(price(x))+'</span>'+
        '<strong>'+(x.own?'입기':'무료 시착')+'</strong>','ys2-nowrow ys2-suggest')).join('');
  }
  function home() {
    const i = v.hero;
    const feature = !i ? '' : artBox(i,'hero',slot(i),'<span class="ys2-sample-tag">예시 장면</span><div class="ys2-overlay">'+
      badge((i.area || groups[i.group])+'  /  '+(six(i)?'6종 세트':i.kind))+'<h1>'+text(i.name)+'</h1>'+
      '<div class="ys2-pitch">'+text(i.location)+'</div>'+
      '<div class="ys2-flex">'+button('detail',i.key,ico('eye')+(i.own?'상세 보기':'시착하기'),'ys2-primary ys2-btn')+
      '<div><b>'+text(price(i))+'</b>'+(i.credit?note('보유 단품 차감'):'')+'</div></div></div>');
    const installed = panel('ys2-now','<div class="ys2-flex"><h3>'+(worn.length?'지금 입은 것 <em>'+worn.length+'</em>':'첫 꾸미기 추천')+'</h3>'+
      link('go','mine','내 옷장')+'</div>'+(worn.length?worn.slice(0,4).map(x=>button('detail',x.key,
      itemIcon(x)+'<span>'+text(kindWorn(x))+'</span><strong>'+text(bare(x))+'</strong>','ys2-nowrow')).join(''):suggestions()));
    return '<div class="ys2-home ys2-scroll">'+heading('상점 홈','시착은 무료예요. 구매를 확정하면 코인을 써요.',
      button('away','',ico('ticket')+'원정 승리 기념표','ys2-link')+link('go','ledger','코인 장부'))+
      '<div data-t8-shop hidden></div>'+
      '<div class="ys2-feature">'+feature+installed+'</div><div class="ys2-subtitle"><h3>한 곳만 바꾸기</h3>'+link('go','all','단품 전체')+'</div>'+
      '<div class="ys2-homecards">'+(v.home||[]).map(i=>tile(i,true)).join('')+'</div>'+
      button('go','calendar',ico('calendar')+'<b>'+text(String(v.season||'').replace(/^20/,''))+' 시즌 기획전</b><span>이번 시즌에 고른 디자인은 다음 시즌에도 쓸 수 있어요.</span><strong>둘러보기 '+ico('next')+'</strong>','ys2-season')+'</div>';
  }
  function tile(i,small=false) {
    const active = !small && sel && sel.key===i.key;
    const amount = '<strong class="'+(i.own?'ys2-mint':small||active?'ys2-gold':'')+'">'+text(i.wear?'벗기':price(i))+'</strong>';
    const meta = six(i)&&i.wear ? '입는 중'+(overs.length?' · '+overs.length+'칸은 단품 우선':'') : i.benefit || (i.wear?'입는 중':i.own?price(i):i.blocked || shortage(i)) || (i.credit?fmt(i.credit)+' 차감':'');
    const line = '<span class="ys2-flex"><b>'+text(i.name)+'</b>'+amount+'</span>';
    const label = small?'<span class="ys2-caption">'+cats(i)+'</span>'+line : line+
      '<span class="ys2-caption '+(i.wear?'ys2-mint':'')+'">'+(six(i)?'':cats(i)+(meta?' · ':''))+text(meta)+'</span>';
    return '<div class="ys2-tilewrap'+(active?' ys2-selected':'')+'">'+
      button('pick',i.key,artBox(i,'tile',slot(i))+label,'ys2-pick',i.name+' · '+(i.wear?'벗기':i.own?'입기':'시착'))+
      heart(i)+button('detail',i.key,ico('eye'),'ys2-eye',i.name+' 상세 보기')+'</div>';
  }
  function tabs() {
    return '<div class="ys2-tabs">'+(v.tabs||[]).map(t=>button('tab',t.id,text(t.name)+
      (t.count!=null || t.id==='on'?'<span>'+text(t.count==null?worn.length:t.count)+'</span>':''),'','',tog(t.id===v.tab))).join('')+'</div>';
  }
  function filters() {
    const opts = {price:'가격 낮은 순',name:'이름순',type:'종류순'};
    return '<div class="ys2-filters">'+(v.view==='mine'?[['all','전체'],['on','장착 중'],['off','미장착']]:[['all','전체'],['can','구매 가능'],['own','보유'],['wish','찜']]).map(([id,s])=>
      button('filter',id,s,'','',tog(id===v.filter))).join('')+
      button('options','',ico('sliders')+'필터','ys2-link','','aria-expanded="'+!!v.options+'"')+
      '<select data-do="sort" aria-label="정렬">'+Object.keys(opts).map(k=>'<option value="'+k+'"'+(v.sort===k?' selected':'')+'>'+opts[k]+'</option>').join('')+'</select></div>';
  }
  function priceLines(i,full) {
    return '<div class="ys2-prices">'+(i.own ? row('내 상품',price(i)) : (six(i)||i.credit?
      row(six(i)?'세트 정가':'상품 정가',fmt(i.list))+(i.credit?row(i.creditLabel || '보유 단품 구매액','−'+fmt(i.credit),'ys2-discount'):''):'')+
      (i.need?note(shortage(i)+(i.basis?' · '+i.basis:'')) : full?row('구매 후 잔액',fmt(v.wallet-i.due),'ys2-due') : ''))+'</div>';
  }
  function cta(i,mini=false) {
    if (mini && i.target) return button('detail',i.key,'적용 대상 선택','ys2-btn ys2-primary ys2-cta');
    return button(i.own?'pick':'buy',i.key,text(i.action || (i.wear?'벗기':i.own?'입기':price(i)+'  ·  구매 확인')),
      'ys2-btn ys2-primary ys2-cta','',(!i.own && (i.blocked || i.need>0) && !i.canBuy)?'disabled':'');
  }
  function mini(i) {
    if(!i) return '';
    return panel('ys2-aside ys2-mini-panel','<div class="ys2-flex"><h3>'+text(i.name)+'</h3>'+
      badge(i.wear?'입는 중':i.own?'보유':'시착 중',i.own?'ys2-mint':'ys2-gold')+'</div>'+
      artBox(i,'mini',slot(i))+'<div class="ys2-flex ys2-see"><b>'+text(six(i)?labels[slot(i)]:i.kind)+'</b>'+
      link('detail',i.key,six(i)?'6종 크게 보기':'크게 보기')+'</div>'+
      '<div class="ys2-mini-meta">'+where(i)+priceLines(i,false)+note(i.blocked || (i.need?'':i.benefit || i.desc || i.info))+'</div>'+cta(i,true));
  }
  function firstLook(mine) {
    const title = mine ? '지금은 기본 모습이에요' : '아직 찜한 상품이 없어요';
    const hint = mine ? '보유 상품에서 입을 상품을 고를 수 있어요. 입은 상품은 여기서 확인하고 벗을 수 있어요.'
      : '상품에 있는 하트를 누르면 여기에 모여요. 다시 누르면 목록에서 빠져요.';
    const shortcuts = (mine ? ['tv','pitch','chat'] : ['tv','user','cards']).map(k =>
      button('go',k,ico(k)+text(groups[k])+ico('next'),'ys2-btn')).join('');
    return '<div class="ys2-panel" style="grid-column:1/-1;width:min(640px,100%);margin:clamp(12px,4vh,54px) auto;align-self:start;text-align:center;padding:clamp(16px,3vh,36px)">' +
      '<h3 style="display:flex;gap:8px;align-items:center;justify-content:center;margin:0 0 12px;font-size:19px">'+ico(mine?'hanger':'heart')+title+'</h3>' +
      '<p style="line-height:1.6;margin:0 auto 18px;font-size:14px;word-break:keep-all">'+hint+'</p>' +
      '<div style="display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap">' +
      (mine ? button('owned','','보유 상품','ys2-btn') : '') + button('go','all','전체 상품','ys2-btn') + '</div>' +
      '<div style="display:flex;justify-content:center;align-items:center;gap:8px;margin-top:20px;flex-wrap:wrap">화면별로 보기'+shortcuts+'</div></div>';
  }
  function noResults(reset) {
    const {picks,groups:areas} = v.alternatives || {picks:[],groups:[]};
    const buttons = 'display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:12px';
    const names = picks.map(({item:i}) => button('detail',i.key,text(i.name+' · '+i.kind),'ys2-btn')).join('');
    const links = areas.filter(k => groups[k]).map(k => button('go',k,text(groups[k]),'ys2-btn')).join('');
    return '<div style="grid-column:1/-1;align-self:start;text-align:center;padding:16px 8px;overflow-wrap:anywhere">'+
      note('조건에 맞는 상품이 없어요.')+(names ? '<div style="'+buttons+';align-items:center">'+
      note(picks.every(p=>p.related)?'비슷한 상품명':'다른 상품 보기')+names+'</div>' : '')+
      '<div style="'+buttons+';align-items:center">'+(links ? note('분류별로 보기')+links : '')+reset+'</div></div>';
  }
  function listing() {
    const isTV = v.group==='tv' && !v.q;
    const big = isTV && ['six','theme'].includes(v.tab);
    const empty = !v.items.length;
    const reset = v.collection?button('dex','','도감으로','ys2-btn'):v.group==='wish' && !v.q ? button('go','all','상품 보기','ys2-btn') : button('reset','','필터 지우기','ys2-btn');
    const wishes=v.group==='wish'&&!v.q?(v.wishItems||[]).filter(i=>!i.own&&!i.blocked):[];
    const summary=wishes.length?'사용 가능 '+fmt(v.wallet)+' · '+wishes.filter(i=>!i.need).length+'개 지금 구매 가능':'';
    return '<div class="ys2-list">'+heading(v.title||groups[v.group],summary?summary:isTV?'단품을 벗으면 그 자리는 입은 세트를 따라요.':'',
      v.collection?link('dex','','도감으로'):v.group==='wish'?link('dex','','도감 보기'):isTV?button('off','sets',ico('undo')+'세트와 6칸 전부 벗기','ys2-btn'):'')+tabs()+
      '<div class="ys2-columns'+(empty?' ys2-empty':'')+'"><div class="ys2-browse">'+filters()+(v.options?panel('ys2-options',v.options):'')+
      '<div class="ys2-scroll ys2-grid'+(big?' ys2-big':'')+'">'+(empty?(v.group==='wish'&&!v.q&&!v.wishCount&&!v.collection?firstLook(false):v.q?noResults(reset):'<div>'+note('조건에 맞는 상품이 없어요.')+reset+'</div>'):
      v.items.map(i=>tile(i)).join(''))+'</div>'+
      (v.more?button('more','','더 보기 · '+v.more+'개 남음','ys2-more ys2-btn'):'')+'</div>'+(empty?'':mini(sel))+'</div></div>';
  }
  function changeRows(i) {
    const n=labels.length-overs.length;
    const priority=overs.some(x=>x.goalFirst);
    const summary=(i.wear?'세트 적용 ': '변경 ')+n+'칸 · '+(priority?'기존 장착':'단품')+' 유지 '+overs.length+'칸';
    const map=labels.map((label,j)=>{
      const own=overs.find(x=>x.slot===j);
      const title=label+' · '+(own?.goalFirst?'골 알림 띠 우선':own?own.name+' 단품 유지':i.wear?i.name+' 적용':bare(v.currentSet)+' → '+bare(i));
      return button('slot',j,text(label)+'<b class="'+(own?'ys2-gold':'ys2-mint')+'">'+
        (own?.goalFirst?'골 띠 우선':own?'단품 유지':i.wear?'적용 중':'변경')+'</b>','',title,tog(slot(i)===j));
    });
    return '<div class="ys2-changes"><h4>'+summary+'</h4><div class="ys2-slot-map">'+map.join('')+'</div></div>';
  }
  function details(i) {
    const set = six(i), book = i.cat==='album', showing = !i.own && v.current ? v.currentItem : i;
    const seq = slot(i), caption = set?'경기 위에서 보기':book?'이번 시즌 앨범':(i.sceneTitle || i.kind);
    const back = button('back','',ico('back')+text(v.q?'검색 결과':(i.area||groups[i.group])))+
      ico('next')+text(v.q?i.area:set?'6종 세트':i.kind)+ico('next')+'<b>'+text(v.q?shortKind(i):bare(i))+'</b>';
    const toggles = i.own||i.cat==='use' ? '' : '<div class="ys2-switch">'+button('compare','current','현재 착장','','',tog(v.current))+
      button('compare','try','시착','','',tog(!v.current))+'</div>';
    const scenes = '<div class="ys2-caption"><span>표시할 장면</span><span>'+(seq+1)+' / 6</span></div>'+
      '<div class="ys2-scenes">'+labels.map((s,j)=>button('slot',j,ico(symbols[j])+s,'','',tog(seq===j))).join('')+'</div>';
    const scene = panel('ys2-stage-panel','<div class="ys2-flex"><h3>'+text(caption)+'</h3>'+(set?badge('예시 장면'):'')+toggles+'</div>'+
      artBox(showing,'scene',seq)+(set?scenes:'<div class="ys2-caption">'+text(book?'예시 장면　·　카드 기록과 순서는 유지돼요.':'예시 장면　·　현재 착장과 사용 기록은 유지돼요.')+'</div>'));
    const info = i.info;
    const meta = set ? changeRows(i) : i.cat==='use' ? '' :
      (i.desc?'<h4>'+text(i.desc)+'</h4>':'')+'<div class="ys2-facts">'+
      row(book?'현재 표지':'현재 착장',v.currentItem?v.currentItem.name:'기본')+
      (i.desc.includes('움직임 없음')?'':row('움직임',i.motion==='정지'?'없음':i.motion))+'</div>';
    const condition = info?'<div class="ys2-info"><b>'+ico('eye')+text(set?labels[seq]+' 표시 조건':'적용 안내')+'</b>'+note(info)+'</div>':'';
    const trim = i.own && Z.LV.includes(i.cat) ? i.extra : '';
    const more = (trim?'':i.extra || '')+(i.cat==='jar'?link('go','ledger','장부에서 보기'):'')+(i.own?link('owned','','보유 상품'):i.wish?link('go','wish','찜 목록'):'')+(i.refundable ? button('refund',i.key,'환불 조건 보기','ys2-link ys2-gold') : '');
    const pace = i.cat==='big'&&!i.own&&i.due>0 ? button('pace',i.key,ico('clock')+'목표까지 몇 경기','ys2-btn ys2-pace-go') : '';
    const aside = panel('ys2-aside ys2-detail-panel','<div class="ys2-receipt-body ys2-scroll" tabindex="0" role="region" aria-label="상품 상세 정보">'+
      '<div class="ys2-caption"><span>'+cats(i)+'</span>'+heart(i)+'</div><div class="ys2-flex"><h3>'+text(i.name)+'</h3>'+
      (i.isNew||i.fresh?badge('신규','ys2-mint'):'')+'</div>'+pace+where(i)+trim+meta+condition+note(i.blocked)+more+priceLines(i,true)+'</div>'+cta(i));
    return '<div class="ys2-detail"><div class="ys2-crumbs">'+back+(i.own?'':button('back','',ico('close')+'시착 끝내기','ys2-btn'))+'</div>'+
      '<div class="ys2-columns">'+scene+aside+'</div></div>';
  }
  function wardrobe() {
    function group(g) {
      return panel('ys2-group','<div class="ys2-outfit"><h3>'+text(g.name)+'</h3><span>'+g.items.length+'개</span>'+
        button('off',g.id,text(g.name)+' 전부 벗기','ys2-gold')+'</div>'+g.items.map(i=>
        '<div class="ys2-worn">'+button('preview',i.key,itemIcon(i)+'<span>'+text(kindWorn(i))+'</span><b>'+text(i.slot>=0?bare(i):i.name)+'</b>'+
          (status(i) ? badge(status(i),part(i)?'ys2-gold':'ys2-mint') : ''),'',i.name+' 벗은 뒤 보기')+
        button('pick',i.key,'벗기','ys2-btn',i.name+' 벗기')+'</div>'+
        button('detail',i.key,text(firstWear.status(i)||i.location)+ico('next'),'ys2-track',i.name+' 표시 정보')).join(''));
    }
    const i = sel || worn[0];
    const compare = (x,label) => artBox(x,'compare',slot(i),'<div class="ys2-overlay">'+note(label)+'<b>'+text(bare(x))+'</b></div>');
    const fallback = v.after?.cat==='ovset' && !/^(base|none)$/.test(v.after.id);
    const ribbon = v.after?.cat==='goal'&&i?.cat==='ovgoal';
    const title = i && (labels[i.slot] || i.kind) || '';
    const key = title.charCodeAt(title.length-1)-44032;
    const subject = title+(key>=0 && key%28?'을':'를');
    const after = i ? panel('ys2-after','<h3>'+text(subject)+' 벗으면</h3>'+note(ribbon?'골 알림 띠가 계속 우선해요.':fallback?'단품 대신 세트의 '+title+' 화면이 보여요.':'해당 화면이 기본 모습으로 돌아가요.')+
      compare(i,'현재')+ico('down')+compare(v.after,'벗은 뒤')+note(fallback?'중계 전체를 벗으면 먹빛 기본으로 돌아가요.':'나머지 착장은 그대로예요.')):'';
    const list = worn.length?'<div class="ys2-columns"><div class="ys2-scroll ys2-outfits">'+(v.groups||[]).map(group).join('')+'</div>'+after+'</div>':
      '<div class="ys2-scroll">'+firstLook(true)+'</div>';
    const report=v.tab==='on'&&worn.length?firstWear.counts(worn):'';
    return '<div class="ys2-mine">'+heading('내 옷장',v.team+'　·　'+(v.scope || '이번 커리어')+(report?'　·　'+report:''),
      button('off','all',ico('undo')+'전부 벗기','ys2-btn'))+tabs()+
      (v.custom?'<div class="ys2-scroll ys2-custom">'+v.custom+'</div>':list)+'<div class="ys2-safe">'+ico('shield')+
      (report?'첫 표시는 장착한 구매품 중 표시나 득점 조건이 확인된 상품만 세요. 꺼진 상품은 따로 표시해요.':'벗어도 상품은 계속 보유해요. 저장한 룩은 그대로 남아요.')+'</div></div>';
  }
  function dialog(c) {
    if(c.pace&&sel)return paceDialog(c,sel,v.wallet);
    const i = c.item;
    let body = '';
    if(i) {
      const hasCredit = i.credit>0;
      const msg = c.message || (i.own?'':i.action && i.action.includes('입기')?'구매하면 바로 입어요.':'');
      body = artBox(i,'receipt',slot(i),'<div class="ys2-overlay"><h3>'+text(i.name)+'</h3><b>'+text(i.area)+'　·　'+text(c.subtitle || (six(i)?'6종 세트':i.kind))+'</b></div>')+
        where(i,'pay')+row(six(i)?'세트 정가':'상품 정가',fmt(i.list))+
        (hasCredit?row(i.creditLabel || '보유 단품 차감　·　산 값 기준','−'+fmt(i.credit),'ys2-discount'):'')+
        row('쓸 코인',fmt(i.due),'ys2-total')+
        '<div class="ys2-balance"><span>잔액</span><b>'+fmt(v.wallet)+'</b>'+ico('go')+'<strong>'+fmt(v.wallet-i.due)+'</strong></div>'+
        (msg?'<b>'+text(msg)+'</b>':'')+
        (c.refund?'<div class="ys2-terms">'+note(c.refund)+(c.help?'<details><summary>환불 조건 보기</summary>'+note(c.help)+'</details>':'')+'</div>':'');
    }
    return '<div class="ys2-veil"><div class="ys2-dialog" role="dialog" aria-modal="true" aria-labelledby="ys2-confirm"'+(i?'':' data-do="generic"')+'>'+
      '<div class="ys2-flex"><h3 id="ys2-confirm">'+text(c.title || (i?'구매 확인':'확인'))+'</h3>'+button('cancel','',ico('close'),'','취소')+'</div>'+
      '<div class="ys2-receipt-body">'+body+(c.html||'')+'</div>'+
      '<div class="ys2-actions">'+button('cancel','','취소','ys2-btn')+button('accept','',text((i && i.due && c.button==='구매하고 입기'?fmt(i.due)+'로 ':'')+(c.button || '확인')),'ys2-primary ys2-btn')+'</div></div></div>';
  }
  let content;
  if(v.view==='home') content=home();
  else if(v.view==='detail' && sel) content=details(sel);
  else if(v.view==='mine' && v.tab!=='owned') content=wardrobe();
  else if(v.view==='custom') content='<div class="ys2-extra"><div class="ys2-scroll ys2-custom">'+(v.custom||'')+'</div></div>';
  else content=listing();
  return '<div class="ys2-frame"'+(v.confirm?' inert':'')+'>'+header()+'<div class="ys2-main">'+content+'</div></div>'+
    (v.confirm?dialog(v.confirm):'')+
    (v.notice||v.undo?'<div class="ys2-notice" role="status">'+text(v.notice)+(v.undo?button('undo','',ico('undo')+'되돌리기','ys2-gold'):'')+'</div>':'');
}


  // Future quotes only. Catalog rows and historical receipts retain their original units.
  const rates=new Map();
  "ovfjc.extra ovcard.flash ovcard.stamp ovwh.whistle ovwh.paper goal.fire goal.slash goal.pixel goal.flash horn.horn horn.crowd horn.fanfare horn.bells horn.airhorn horn.drum ntag.nmatch ntag.poster ntag.emblem ntag.ball mcsay.radio mcsay.tele mcsay.chat flow.mono flow.neon flow.sunset flow.ice flow.forest flg.ball flg.star flg.fire flg.flag mcst.tv mcst.chalk mcst.led mctl.tick mctl.type mctl.note tl.stamp tl.line tl.pixel tl.gold mclt.sheet mclt.tv mclt.scout mxf.ring mxf.shield mxf.hex rt.mono rt.heat rt.metal rt.aurora rt.street rt.candy rt.gem crown.on crown.fire crown.diamond crown.laurel crown.star crown.thunder crown.cosmic mcsub.tele mcsub.memo ovchat.glass ovnick.init ovnick.arm ovnick.ink ovnick.gold ovpred.ticket ovpred.note ovpred.dot ovpred.vip ovng.slip ovng.neon ovng.hand ovbadge.tag ovbadge.shield ovbadge.medal ovbadge.crown emote.cheer emote.boss emote.meme emote.local emote.weather emote.derby emote.tactic cap.sticky cap.hand cap.chalk cap.team cap.pixel cap.lcd cap.crt cap.term cap.card cap.pitch cap.sakura cap.summer cap.autumn cap.winter cap.spooky cap.xmas cap.boxing frame.scarf frame.neon frame.laurel frame.trophy gpack.gpack paper.tab nplate.brass nplate.wood nplate.marble album.cream ccase.toploader cback.wine cback.ledger cback.carbon cpack.kraft cpack.foilp cpack.tin jar.glass jar.tin jar.ceramic use.paper use.chant".split(' ').forEach(k=>rates.set(k,300));
  "ovfjc.chrome ovfjc.sprint ovfjc.folio ovpp.sprint ovpp.folio ovtop.bug ovtop.ticket ovtop.board ovtop.dot ovtop.flip2 ovtop.pennant ovtop.slate3 ovtop.scarf2 ovtop.sprint ovtop.folio ovtop.sYY ovgoal.net ovgoal.flood ovgoal.shutter ovgoal.chant ovgoal.sprint ovgoal.folio ovgoal.sYY ovother.sprint ovother.folio ovrank.odo ovrank.flip ovrank.chalk ovko.tunnel ovko.coin ovko.chant ovcard.ref ovsub.led ovsub.sign ovsub.board ovsub.band ovft.chalk ovft.wboard ovwh.board sbst.arcade sbst.neon sbst.led sbst.glitch sbst.sakura sbst.synth sbst.chrome sbst.ice sbst.scarf sbst.tape sbst.kit goal.neon goal.bolt goal.scarf goal.sakura goal.cards horn.orch horn.choir horn.anthem horn.myst flow.rainbow flow.nmatch flow.poster flow.emblem xgs.chalk xgs.neon xgs.osc q15.paper q15.neon q15.film mcsea.podium mcsea.wall mcsea.tcard mxp.nmatch mxp.poster mxf.laurel rt.myst crown.myst htb.chalk htb.wb htb.tab mcft.whistle mcft.paper mcft.board ovchat.led ovchat.booth ovchat.scarf ovchat.slate2 ovchat.forum ovchat.bus ovchat.group ovchat.radio ovchat.kit ovchat.sYY ovpred.sYY emote.record emote.legend emote.drama emote.myst cap.comic cap.cast cap.neon cap.gold cap.ticker cap.ruby cap.fire cap.galaxy cap.rainbow cap.press cap.sprint cap.folio voice.caster voice.busan voice.butler voice.idol voice.cold voice.sage paper.pink paper.eve paper.sport nplate.gold nplate.sYY opn.light opn.film nxc.ticket nxc.prog scb.cork scb.file album.leather album.carbon ccase.slab cback.foil cback.sYY cpack.vault dbg.tifo dbg.gold dbg.aurora jar.gold use.rem use.gold use.frame".split(' ').forEach(k=>rates.set(k,800));
  "ovset.terrace ovset.paper ovset.day ovfjc.plate ovfjc.bcast ovfjc.orbit ovpp.bcast ovpp.orbit ovtop.bcast ovtop.orbit ovgoal.mosaic ovgoal.smoke ovgoal.bcast ovgoal.orbit ovother.bcast ovother.orbit ovft.tablet sbst.flame sbst.storm sbst.night sbst.aurora sbst.gold sbst.galaxy sbst.champ sbst.cosmic sbst.phoenix sbst.dragon sbst.eclipse sbst.flip sbst.wood sbst.dial sbst.nmatch sbst.poster sbst.emblem goal.fwork goal.space goal.gold goal.dragon goal.phoenix goal.eclipse goal.kop goal.extra goal.chalk goal.tunnel engr.lg engr.cup engr.unb bmi.smoke bmi.tifo bmi.fireworks bmi.drone bmi.stadium flow.laser flow.plasma flow.myst mxp.emblem bg.snow bg.aurora bg.home bg.galaxy bg.flares bg.tifo ovchat.prog cap.holo cap.diamond cap.l3 cap.bcast cap.orbit ltb.paper ltb.tv ltb.led ltb.castle troom.marble troom.glass troom.navy opn.press cer.stamp cer.ribbon cer.bus album.gold ccase.wood ccase.onyx dbg.myst".split(' ').forEach(k=>rates.set(k,1800));
  "ovset.night ovset.chalk ovset.hall ovset.led ovset.sprint ovset.folio bg.nebula bg.myst dth.derby dth.stadium dth.galaxy ltb.olymp ltb.myst troom.night big.stand big.poster".split(' ').forEach(k=>rates.set(k,3600));
  "ovset.bcast ovset.orbit big.statue".split(' ').forEach(k=>rates.set(k,8100));
  "big.museum".split(' ').forEach(k=>rates.set(k,18000));
  feature.price=(k,old)=>{
    const tier=rates.get(k.replace(/\.s\d\d$/,'.sYY'));
    const d=liveShop().shop2Deal;
    let value=tier==null?old||0:tier;
    if(d && d.key===k && d.day===ledgerDay() && d.price>0) value=Math.min(d.price,value);
    return value;
  };
  feature.estimate=i=>{
    if(!i.need || i.blocked || i.cat==='big')return; // Large goals compare three rates on demand.
    const logs=(liveShop().log||[]).filter(r=>r&&!r.qr&&!r.pot&&(!r.source || /^(direct|match)$/.test(r.source))).slice(0,10);
    const per=logs.length>=3 ? logs.reduce((v,r)=>v+(+r.total||0),0)/logs.length : X.perMatch();
    if(per>0) i.matches=Math.ceil(i.need*X.CUR.per/per);
    i.basis=logs.length>=3?'최근 정산 기준':'초기 추정';
  };

  // Old direct settlements have no source flag. Never count a jar, correction,
  // or the donation component a second time. Convert ledger units only once.
  function pacePlan(log,unit,due,wallet,remaining){
    const count=[0,0], sum=[0,0];
    for(const r of Array.isArray(log)?log.slice(0,60):[]){
      if(!r||r.pot||r.fix||(r.source&&!/^(direct|match|qr|quick)$/.test(r.source)))continue;
      const total=typeof r.total==='string'&&r.total.trim()?Number(r.total):r.total;
      if(!Number.isSafeInteger(total)||total<0)continue;
      const k=r.qr||r.source==='qr'||r.source==='quick'?1:0;
      count[k]++;sum[k]+=total;
    }
    const direct=count[0]>=3?sum[0]/count[0]/unit:875;
    const quick=count[1]>=3?sum[1]/count[1]/unit:240;
    const sample=count[0]<3||count[1]<3;
    const mix=sample?[36,10]:count;
    const avg=(direct*mix[0]+quick*mix[1])/(mix[0]+mix[1]);
    const left=Number.isSafeInteger(remaining)&&remaining>=0?remaining:null;
    const need=Math.max(0,due-wallet);
    const rows=[direct,avg,quick].map((income,i)=>{
      const rate=Math.round(income);
      return {rate,example:i===1?sample:count[i/2]<3,
        games:!need?0:rate>0?Math.ceil(need/rate):null,
        balance:left===null?null:wallet+left*rate};
    });
    return {rows,need,left,mix,sample,count};
  }

  function paceDialog(c,i,wallet){
    const d=data(), plan=pacePlan(liveShop().log,X.CUR.per,i.due,wallet,d.status?.remaining);
    const {rows,need,left,mix,sample}=plan, names=['직관','혼합','즉결'];
    const chosen=rows[c.mode], amount=chosen.balance;
    const percent=n=>Math.min(100,Math.max(0,n/i.due*100));
    const meter=n=>'<div class="yp-track" aria-hidden="true"><i style="width:'+percent(n)+'%"></i></div>';
    const comparison=rows.map((r,j)=>'<tr'+(j===c.mode?' class="yp-picked"':'')+'><th scope="row">'+
      '<button type="button" data-do="pace-mode" data-val="'+j+'" aria-pressed="'+(j===c.mode)+'">'+names[j]+
      (r.example?' <span>예시</span>':'')+'</button></th><td>'+fmt(r.rate)+'</td><td>'+
      (r.games===null?'계산 보류':r.games?'약 '+r.games+'경기':'목표 달성')+'</td><td>'+
      (r.balance===null?'미확인':fmt(r.balance))+'</td></tr>').join('');
    const basis=sample?'정산이 3건 미만인 방식은 예시예요. 혼합은 직관 '+mix[0]+'경기와 즉결 '+mix[1]+'경기 비율이에요.':
      '이 지갑의 최근 정산에서 직관 '+mix[0]+'경기와 즉결 '+mix[1]+'경기를 섞은 평균이에요.';
    const forecast=amount===null?'남은 경기 수를 확인하면 시즌 말 잔액을 보여요.':
      !need?'지금 모은 코인으로 목표 금액을 채웠어요.':
      !left?'남은 리그 경기가 없어요. '+fmt(need)+'가 더 필요해요.':
      names[c.mode]+' 기준으로 '+(amount<i.due?fmt(i.due-amount)+'가 더 필요해요.':'남은 리그 경기 안에 목표 금액을 채울 수 있어요.');
    const fixtures=left&&Array.isArray(d.next)?d.next.filter(g=>g?.league===true&&g.opp&&
      /^\d{4}-\d\d-\d\d$/.test(g.date)&&(!d.gameDate||g.date>=d.gameDate)).slice(0,left):[];
    const schedule=fixtures.length?'<details><summary>남은 일정 보기</summary><ul>'+
      fixtures.map(g=>'<li>'+esc(g.date.slice(5).replace('-','.'))+'　'+esc(g.opp)+(g.home===true?' 홈':g.home===false?' 원정':'')+'</li>').join('')+
      '</ul>'+(fixtures.length<left?'받은 리그 일정만 보여요.':'')+'</details>':'';
    const title=i.key==='big.museum'?'클럽 박물관':i.name;
    return '<div class="ys2-veil"><div class="ys2-dialog ys2-pace" role="dialog" aria-modal="true" aria-labelledby="yp-title">'+
      '<div class="yp-line"><div><b>Y코인 상점　/　큰 목표</b><h3 id="yp-title">'+esc(title)+'까지 몇 경기 남았나요?</h3></div>'+
      '<button type="button" aria-label="닫기" data-do="cancel">×</button></div>'+
      '<div class="yp-grid"><div class="yp-cover'+(c.artOn?' yp-photo':'')+'"><b>구단 기념물</b><strong>'+esc(i.name)+'</strong>'+fmt(i.due)+'</div>'+
      '<div class="yp-rates"><h4>관전 방식별 예상</h4><table aria-label="관전 방식별 예상 수입과 기간"><thead><tr>'+
      '<th>관전 방식</th><th>경기당</th><th>필요한 경기</th><th>'+(left===null?'시즌 말 잔액':left+'경기 뒤 잔액')+'</th></tr></thead>'+
      '<tbody>'+comparison+'</tbody></table><div class="yp-basis">'+basis+'</div></div>'+
      '<div class="yp-amount"><div class="yp-line">지금 모은 코인<b>목표의 '+(need?Math.min(99,Math.round(percent(wallet))):100)+'%</b></div>'+
      '<div><strong>'+fmt(wallet)+'</strong>　/　'+fmt(i.due)+'</div>'+meter(wallet)+'<div class="yp-line">더 모을 금액<b>'+fmt(need)+'</b></div></div>'+
      '<div class="yp-season" aria-live="polite"><div class="yp-line"><h4>이번 시즌에 살 수 있나요?</h4><b>'+
      (left===null?'리그 일정 미확인':'리그 '+left+'경기 남음')+'</b></div><div>'+forecast+'</div>'+
      (amount===null?'':meter(amount)+'<div class="yp-line">시즌 말 예상 잔액<b>'+fmt(amount)+'　/　'+fmt(i.due)+'</b></div>')+'</div></div>'+
      '<div class="yp-line yp-foot">컵과 시즌 말 보상은 빼고, 추가 지출 없이 계산했어요.'+schedule+'</div></div></div>';
  }


  function inScope(k,group){
    const [c]=split(k);
    if(town(c)||/^(gear|use)$/.test(c))return false;
    if(group==='sets')return c==='ovset'||slots.includes(c);
    if(group==='tv'&&c==='cap')return true;
    return group==='all'||(places[c]||['archive'])[0]===group;
  }
  function snapshot(s){return JSON.stringify([s.eq,s.shop2Off||{}]);}
  function removeLooks(group,keys,before){
    const scope=B.key();
    const ok=tx(s=>{
      if(before!==snapshot(s))return false;
      if(keys.some(k=>!active(s,k)||!equip(s,k,false)))return false;
      if(group==='sets'||group==='tv'||group==='all')s.eq.ovset='base';
      detach(s);
    });
    if(ok)undoState={scope,keys,after:snapshot(liveShop())};
    return ok;
  }
  feature.off=group=>{
    const s=liveShop(), keys=wornKeys(s).filter(k=>inScope(k,group)), before=snapshot(s);
    if(!keys.length){notify('이미 기본 모습이에요.');return false;}
    const run=()=>removeLooks(group,keys,before);
    if(group==='all'){
      pending={title:keys.length+'개를 벗을까요?',button:'전부 벗기',done:'모두 벗었어요.',keepUndo:true,
        html:'<p>보유 상품과 저장한 룩은 그대로예요.</p><p>'+keys.map(k=>esc(entry(k)?.name||k)).join(' · ')+'</p>',run};
      draw();return true;
    }
    const ok=run();
    notify(ok?keys.length+'개를 벗었어요.':'저장하지 못했어요.');
    return ok;
  };
  feature.undo=()=>{
    const u=undoState;
    if(!u||u.scope!==B.key())return;
    const ok=tx(s=>{
      if(snapshot(s)!==u.after)return false;
      const eligible=u.keys.filter(k=>ledgerOwn(s,k));
      if(!eligible.length)return false;
      detach(s);
      return eligible.every(k=>equip(s,k,true));
    });
    if(ok)forgetUndo();
    notify(ok?'착장을 되돌렸어요.':'다른 창의 변경을 확인해 주세요.');
  };


  feature.names={"ovset.terrace":"테라스","ovset.paper":"1면 헤드라인","ovset.day":"토요일 3시","ovset.night":"심야 중계석","ovset.chalk":"작전판","ovset.hall":"명예의 전당","ovset.led":"전광판","ovfjc.chrome":"크롬 테두리","ovfjc.plate":"금속 명판","ovpp.bcast":"방송 선수 기록판","ovpp.sprint":"스프린트 선수 기록판","ovpp.folio":"폴리오 선수 기록판","ovpp.orbit":"오비트 선수 기록판","ovgoal.bcast":"방송 골 띠","ovgoal.sprint":"스프린트 골 띠","ovgoal.folio":"폴리오 골 띠","ovgoal.orbit":"오비트 골 띠","horn.horn":"두 음 경적","horn.airhorn":"세 번 나팔","ovchat.led":"빛줄 테두리","cap.sticky":"접착 메모","voice.caster":"해설위원","voice.busan":"부산 사투리","voice.butler":"집사","voice.idol":"아이돌 매니저","voice.cold":"냉철한 분석가","voice.sage":"축구 도사","troom.navy":"남색 전시실","use.evt":"팬 이벤트 지정","use.rem":"카드 은박 마감","use.frame":"기록 액자"};


  const aliases={ovfjc:'골카드 득점자 골 넣은 선수 카드 케이스',ovpp:'선수 기록 PP',ovtop:'상단 창 카드',cap:'자막 말풍선 캡션',album:'스티커북 표지',ccase:'카드 케이스 앨범 액자',title:'호칭 칭호 감독',voice:'말투 문체',sbst:'득점판 스코어',paper:'신문 지면',flow:'그래프',set:'묶음 패키지 코디'};
  const norm=t=>String(t||'').normalize('NFKC').replace(/[\s._·\/-]+/g,'').toLowerCase();
  function score(i,q){
    if(!q)return 1;
    if([i.key,i.kind,i.area].some(x=>norm(x)===q))return 4;
    if([i.name,i.oldName].some(x=>norm(x).includes(q)))return 3;
    if([i.key,i.kind,i.area,i.location,aliases[i.cat],i.cat==='set'?outfitKeys(i.id).join(' '):''].some(x=>norm(x).includes(q)))return 2;
    return norm(i.desc).includes(q)?1:0;
  }
  // Compare adjacent characters, including Korean jamo, only after normal search misses.
  function similar(rows,q) {
    const pairs = s => {
      const a = Array.from(s.slice(0,64).normalize('NFD'));
      return new Set(a.slice(1).map((ch,i) => a[i]+ch));
    };
    const wanted = pairs(q);
    const ranked = rows.map(i => {
      const name = norm(i.name), parts = pairs(name);
      let hit = 0;
      for (const p of parts) if (wanted.has(p)) hit++;
      return {i,name,rank:hit / Math.max(1,wanted.size + parts.size)};
    }).sort((a,b) => b.rank - a.rank);
    const names = new Set(), picks = [], groups = new Set();
    for (const {i,name,rank} of ranked) {
      if (picks.length < 2 && name && !names.has(name)) {
        names.add(name); picks.push({item:i,related:rank > 0});
      }
      if (groups.size < 3) groups.add(i.group);
      if (groups.size === 3 && picks.length === 2) break;
    }
    return {picks,groups:[...groups]};
  }
  feature.search=(rows,v)=>{
    const q=norm(ui.q);
    if(ui.expanded){
      const option=(k,name,values)=>'<label>'+name+' <select data-do="'+k+'">'+values.map(([id,n])=>'<option value="'+id+'"'+((ui[k]||'')===id?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
      v.options=(q?cmd('local','',ui.local?'현재 분류만 ✓':'현재 분류만'):'')+
        option('extra','상태',[['','전체'],['absent','미보유'],['show','표시 가능'],['req','기간·조건']])+
        option('band','가격',[['','전체'],...['300','800','1800','3600','8100','18000'].map(n=>[n,fmt(n)])])+
        option('motion','효과',[['','전체'],...['정지','순간','지속','소리','확인 필요'].map(k=>[k,k==='정지'?'움직임 없음':k])])+cmd('reset','','필터 지우기');
    }
    const eligible=[];
    const list=rows.filter(i=>{
      if(ui.filter==='on'&&!i.wear||ui.filter==='off'&&i.wear||ui.filter==='can'&&!i.canBuy||ui.filter==='own'&&!i.own||ui.filter==='wish'&&!i.wish)return false;
      if(ui.extra==='absent'&&i.own||ui.extra==='show'&&!i.visible||ui.extra==='req'&&!i.req)return false;
      if(ui.band && +ui.band!==i.due||ui.motion&&ui.motion!==i.motion)return false;
      if(q)eligible.push(i);
      i.rank=score(i,q);return i.rank>0;
    });
    if(q && !list.length)v.alternatives=similar(eligible,q);
    list.sort((a,b)=>ui.sort==='price'?a.due-b.due:ui.sort==='name'?a.name.localeCompare(b.name,'ko'):b.rank-a.rank||a.kind.localeCompare(b.kind,'ko'));
    return list;
  };
  feature.searchAction=(op,k)=>{
    if(op==='wish'){
      const ok=tx(s=>{
        const w=s.wish||(s.wish={});
        if(w[k])delete w[k];else if(!ledgerOwn(s,k))w[k]=1;else return false;
      },false);
      notify(ok?((liveShop().wish||{})[k]?'찜에 담았어요.':'찜에서 뺐어요.'):'이미 보유했거나 저장하지 못했어요.');
      return true;
    }
    if(op==='filter'&&ui.collection){ui.collection='';ui.extra='';}
    if(op==='filter'||op==='sort'||op==='extra'||op==='band'||op==='motion')ui[op]=k;
    else if(op==='options')ui.expanded=!ui.expanded;
    else if(op==='reset')Object.assign(ui,{collection:'',filter:'all',extra:'',band:'',motion:'',q:'',sort:'type',expanded:false,local:false});
    else if(op==='local')ui.local=!ui.local;
    else return false;
    ui.limit=12;ui.selected='';ui.scroll=0;draw();return true;
  };


  const readOpt=k=>{try{return localStorage.getItem('yagobi.'+k);}catch(_){return null;}};
  const isSilent=()=>!liveShop().snd||!!(Y.muted&&Y.muted('goal'));
  const hints={
    opn:'시즌 첫 리그 일정에서 한 번만 보여요.',cer:'새 우승을 기록할 때만 보여요.',
    ovother:'다른 경기의 득점 소식이 있을 때 보여요.',ovrank:'순위가 바뀔 때 보여요.',
    ovko:'경기가 시작될 때 보여요.',ovcard:'경고와 퇴장 때만 보여요.',ovsub:'교체 소식이 있어야 보여요.',
    ovft:'경기 종료 카드 본체만 바꿔요.',ovwh:'경기 종료 카드가 나타날 때만 보여요.',
    ovnick:'내가 쓴 메시지에서만 보여요.',frame:'비서 사진을 숨겼다면 액자도 보이지 않아요.',
    voice:'문장 표현만 바뀌어요. 시착하면 체험 횟수는 그대로예요.',
    ovpred:'카드 모양만 바뀌어요.',ovng:'카드 모양만 바뀌어요.',jar:'보너스 지급액은 그대로예요.',
    cpack:'포장 외형만 바뀌어요. 선수 카드는 들어 있지 않아요.',sbst:'점수판 기본음은 착용한 골 소리를 따라요.'
  };
  // One destination per catalogue family. A preview never changes a display preference.
  const locations={
    ovfjc:'FM 위 · 우리 팀 득점 뒤 선수 카드',ovpp:'FM 위 · 경기 중 선수 기록판',
    ovtop:'FM 위 · 경기 중 상단 정보창',ovgoal:'FM 위 · 우리 팀 골 연출',
    cap:'FM 위 · 경기 중 비서가 말할 때',ovother:'FM 위 · 다른 경기의 득점 소식',
    ovset:'FM 위 · 경기 중 중계 창',ovrank:'FM 위 · 실시간 순위가 바뀔 때',
    ovko:'FM 위 · 킥오프 안내',ovcard:'FM 위 · 경고나 퇴장이 나올 때',
    ovsub:'FM 위 · 선수 교체 안내',ovft:'FM 위 · 경기 종료 카드',ovwh:'FM 위 · 종료 카드가 나타날 때',
    ovchat:'FM 위 · 팬 채팅 창',ovnick:'팬 채팅 · 내가 쓴 메시지',ovbadge:'팬 채팅 · 내 순위 배지',
    ovpred:'팬 채팅 · 승부 예측이 열릴 때',ovng:'팬 채팅 · 다음 골 예측이 열릴 때',
    sbst:'매치센터 · 경기 중 점수판',goal:'매치센터 · 득점 알림 띠와 FM 위 골 연출',
    horn:'매치센터 · 우리 팀 득점 때 재생',flg:'매치센터 · 경기 흐름에 우리 골이 찍힐 때',
    ntag:'매치센터 · 득점자의 시즌 득점 수',mctl:'매치센터 · 우리 팀 득점 타임라인',
    mcft:'매치센터 · 경기 종료 후 결과',htb:'매치센터 · 하프타임 리포트',bmi:'매치센터 · 빅매치 킥오프',
    mxp:'매치센터 · 포메이션 보기',mxf:'매치센터 · 포메이션의 선수 사진',
    mcsub:'매치센터 · 교체 타이밍 안내',crown:'매치센터 · 최고 평점 선수',
    frame:'비서 · 프로필 사진 둘레',voice:'비서 · 경기 중 한마디',gpack:'비서 · 우리 팀 득점 대사',
    emote:'팬 채팅 · 팬이 응원 문구를 쓸 때',title:'팬 채팅 · 내 이름 옆',
    dth:'홈 · 오늘 카드',ltb:'홈 · 리그 순위표',paper:'홈 · 오늘 신문 미리보기',troom:'기록실 · 트로피룸',
    nplate:'기록실 · 감독 명패',opn:'홈 · 새 시즌 첫 리그 일정',cer:'새 우승이 확정되는 순간',
    nxc:'홈 · 다음 경기 카드',scb:'이적시장 · 후보 보드',album:'클럽하우스 · 시즌 앨범 표지',
    ccase:'클럽하우스 · 앨범의 카드 칸',cback:'클럽하우스 · 카드를 뒤집을 때',
    cpack:'클럽하우스 · 카드 포장을 열 때',dbg:'클럽하우스 · 시즌 덱',jar:'코인 장부 · 이번 시즌 지급 대기',
    'big.stand':'FM 위 · 팬 채팅의 응원석 이름','big.poster':'시즌 결산 · 극장판 표지',big:'기록실 · 트로피룸',set:'매치센터 · 아래 구성품에 해당하는 장면',
    'use.gold':'업적 · 선택한 업적의 메달','use.rem':'클럽하우스 · 선택한 선수 카드',
    'use.frame':'기록실 · 트로피룸의 적중 액자','use.paper':'기존 예약 · 다음 경기 신문',
    'use.evt':'기존 예약 · 다음 경기 팬 이벤트','use.chant':'기존 예약 · 다음 경기 응원가'
  };
  const placeOf=(c,k)=>locations[k]||locations[c]||((places[c]?.[0]==='pitch'?'매치센터 · ':'')+(places[c]?.[1]||'보관함 · 구형 상품'));
  const windowKey={ovfjc:'fj',ovgoal:'goal',ovpp:'pp',cap:'cap',ovchat:'on',ovnick:'on',ovbadge:'on',ovpred:'on',ovng:'on'};
  const switchNames={on:'팬 채팅',gslive:'정보창',pp:'선수 기록판',goal:'골 연출',cap:'비서 자막',
    fj:'다 보여주기',lab:'실험실 득점 카드',mode:'방송 모드',sound:'상점 효과음',coach:'비서 경기 중 한마디'};
  const objOpt=k=>{try{return JSON.parse(readOpt(k))||{};}catch(_){return {};}};
  function displayPrefs(){
    const o=objOpt('overlay'), f=objOpt('fanchat'), c=objOpt('coach'), mode=readOpt('ovmode');
    return {mode,native:data().liveMatch?.infm===true?readOpt('infm.pcs')||'':'',infm:readOpt('infm')==='1',
      on:o.on!==false&&f.on!==false&&f.ov!==false,pp:o.pp!==false,cap:o.cap===true||(o.cap==null&&o.on===true),
      goal:o.goal!==false,gslive:o.gstrip!==false&&o.gslive!==false,lab:readOpt('lab.fjcard')==='1',
      fj:readOpt('fjmode')==='all',coach:c.freq!=='off'&&c.where?.live!==false,
      sound:!!liveShop().snd,mute:readOpt('mute')==='1'||readOpt('mute.goal')==='1'};
  }
  let prefs;
  function gate(c,p){
    const flags=[], web=/^ov/.test(c)||c==='cap', sw=windowKey[c]||'gslive';
    if(web){
      const owner=({ovfjc:'scorer',ovpp:'pp',ovother:'othergoal',ovgoal:'goal',cap:'cap'})[c];
      if(owner&&(owner==='scorer'||p.infm)&&p.native.includes(','+owner+','))return {reason:'FM에서 표시 중 · 웹 창은 현재 숨김'};
      if(sw!=='goal'&&(p.mode==='minimal'||p.mode==='basic'&&!['pp','on'].includes(sw)))flags.push('mode');
      if(!p[sw])flags.push(sw);
      if(sw==='fj'){
        if(!p.goal)flags.push('goal');
        if(!p.lab)flags.push('lab');
      }
    }
    if(/^(cap|voice|gpack|mcsay)$/.test(c)&&!p.coach)flags.push('coach');
    if(c==='horn'){
      if(p.mute)return {reason:'골 소리 음소거 중 · 소리 설정에서 켜세요'};
      if(!p.sound)flags.push('sound');
    }
    return flags.length?{flags,reason:flags.map(k=>switchNames[k]).join(' · ')+' 꺼짐'}:null;
  }
  function goalFirst(){return !!S.eq('goal')&&readOpt('sb.goalfx')===S.eq('goal');}
  function guide(i){
    const c=i.cat, six=i.six, all=six?slots:c==='ovset'?classicSlots:
      c==='set'?outfitKeys(i.id).map(k=>split(k)[0]):[c];
    const seq=six&&ui?.selected===i.key?ui.slot||0:0;
    i.location=placeOf(six?slots[seq]:c,i.key);
    if(document.body.classList.contains('yg5')&&places[c]?.[0]==='pitch'){
      if(/^(sbst|mxp|mcst|mclt)$/.test(c))i.location+=' · 경기 한눈에와 상세';
      else if(!/^(horn|htb|mcft|bmi|set)$/.test(c))i.location=i.location.replace('매치센터 · ','매치센터 → 경기 상세 · ');
    }
    i.gates=[];
    i.ribbon=(c==='ovset'||c==='ovgoal')&&goalFirst();
    if(c==='ovset')i.held=all.filter(part=>S.eq(part)&&!(part==='ovgoal'&&i.ribbon));
    let visible=0;
    for(const part of all){
      if(c==='ovset'&&S.eq(part)||part==='ovgoal'&&i.ribbon)continue;
      const hidden=gate(i.key==='big.stand'?'ovchat':part,prefs);
      if(hidden)i.gates.push({...hidden,part:i.key==='big.stand'?'ovchat':part});
      else visible++;
    }
    i.visible=!!visible&&!i.blocked;
    if(c==='ovset'&&!visible&&!i.gates.length)i.info='모든 칸에 기존 장착품이 우선해요. 옷장에서 벗으면 세트가 보여요.';
    if(c==='ovgoal'&&S.eq('goal'))i.info='입은 골 알림 띠가 골 연출에 우선할 수 있어요.';
  }
  function where(i,mode=''){
    const set=i.six||i.cat==='ovset'||i.cat==='set';
    const lines=i.gates.map(g=>{
      const part=places[g.part]?.[1];
      const label=(set&&part&&!g.reason.startsWith(part)?part+' · ':'')+g.reason;
      return '<div class="ys2-hidden"><span>'+esc(label)+'</span>'+
        (mode==='pay'?'':cmd(g.flags?'enable':'settings',g.part,g.flags?'켜기':'설정 열기'))+'</div>';
    });
    const seen=firstWear.record(i.key);
    return '<div class="ys2-where"><strong>어디서 보여요?</strong> '+esc(i.location)+
      (i.ribbon?'<div class="ys2-gold">골 알림 띠 우선 · 옷장에서 띠를 벗으면 골 연출이 보여요.</div>':'')+
      (mode==='pay'&&i.held?.length?'<div>단품 유지 · '+esc(i.held.map(c=>places[c]?.[1]).join(' · '))+'</div>':'')+
      (lines.length?'<div class="ys2-gold">현재 숨김 · '+(i.gates.every(g=>g.flags)?
        (set?'아래 칸은':'이 기능은')+' 꺼져 있어서 안 보여요.':'표시 설정을 확인하세요.')+'</div>'+lines.join(''):'')+
      (seen?'<div class="ys2-first">'+esc(seen)+'</div>':'')+'</div>';
  }
  function enable(c){
    const g=gate(c,displayPrefs());
    if(!g?.flags)return draw();
    const flags=g.flags;
    pending={title:'표시를 켤까요?',button:'켜기',done:'표시 설정을 저장했어요.',keepUndo:true,
      html:'<p>'+esc(flags.map(k=>switchNames[k]).join(' · '))+'</p><p>이 기기의 설정만 바꿔요. 코인은 쓰지 않아요.</p>'+
        (flags.includes('mode')?'<p>방송 모드에서는 이미 켜 둔 다른 창도 나타나요.</p>':'')+
        (flags.includes('coach')?'<p>비서가 꺼져 있으면 보통 빈도로 켜요.</p>':''),
      run:()=>{
        if(data().archive||JSON.stringify(g.flags)!==JSON.stringify(gate(c,displayPrefs())?.flags))return false;
        for(const k of flags){
          if(k==='sound'){if(!tx(s=>{s.snd=true;},false))return false;}
          else if(k==='mode'){
            if(Y.mods.ovmode){if(!Y.mods.ovmode.choose('broadcast',Y.ovApply))return false;}
            else {localStorage.setItem('yagobi.ovmode','broadcast');Y.loadMod('ovmode',()=>Y.ovApply?.());}
          }else if(k==='lab')localStorage.setItem('yagobi.lab.fjcard','1');
          else if(k==='coach'){
            const cfg=objOpt('coach');
            if(cfg.freq==='off')cfg.freq='normal';
            cfg.where={...cfg.where,live:true};
            localStorage.setItem('yagobi.coach',JSON.stringify(cfg));
          }else if(Y.ovck)Y.ovck.set(k,true);
          else return false;
        }
        Y.ovApply?.();
        return !gate(c,displayPrefs());
      }};
    draw();
  }

  // Watch only unresolved, committed looks, after the shop has been opened.
  // Keep these local observations separate from receipts and currency sync.
  const firstWear=(()=>{
    const targets={
      sbst:'#y5Match.ym-live .ym-score,#sbSlim .sbh.sbbc .sbh-sc,#sbSlim .sbs-bar,#view-game .bx .bx-d',
      goal:'.sbh-gs .gs.gl:not(.bad,.gf),.sbx-gl',bg:'.mtc-live.full',engr:'.sbs-eng',
      ntag:'.sbh.sbbc .sbh-sl em',mcsay:'.sbh .sbh-co',bmi:'.bgm-in',flow:'.mfl-plot:not(.xg) .ln.us',
      flg:'.mfl-plot .mk.goal.us',xgs:'.mxg .mfl-plot.xg',q15:'.msr-b,.zt-card',mcst:'#y5Match.ym-live .ym-bars,.mtc-bar .spb',
      mctl:'.mtc-tl .mtc-ev.us .yic-goal',tl:'.mtc-tl .yic,.sbh-tl .sbh-tlm',mcsea:'.msr2 .msr2-r',
      mclt:'#y5Match.ym-live .ym-league tr.ours,.ltable tr.mine',mxp:'#y5Match.ym-live .ym-pitch,.mx-pitch',mxf:'.mx-pitch .mx-p .mx-f',rt:'.mtc-live.full .mtc-man .rt,.mx-pitch .mx-r',
      crown:'.mtc-man.ysk-mvp .rt,.mx-pitch .mx-p.star .mx-r',mcsub:'.mtc-subl .msl',htb:'.ht-pop .ht-hd',
      mcft:'.ftc-w',dth:'.card.today',ltb:'.card.ltable',paper:'.mp-tz',troom:'.cabinet,.cab-board',
      nplate:'.ynp-plate',nxc:'.card.mday',scb:'.card.pl-card',album:'#view-cards .cd-stk',
      ccase:'#view-cards .cd-album .cd-slot',cback:'.yflip-back',cpack:'.packpop .pack-box',
      dbg:'#view-deck.on',emote:'.fc-emo','big.statue':'.ysh-stat','big.museum':'.ysh-mus',frame:'.co-av',ovnick:'.fc-n.st-me',ovpred:'.fc-pred:not(.off)',ovbadge:'.fpl-me .fpl-nm',ovng:'.ybng-pin'
    };
    const signals={'yagobi.gwgoal':'ovgoal','yagobi.fjshow':'ovfjc','yagobi.ovcapup':'cap','yagobi.fc.seen':'ovchat',
      'yagobi.pph':'ovpp','yagobi.ovnote.cur':'ovtop','yagobi.goalseq.card':'ovfjc','yagobi.goalseq.goal':'ovgoal'};
    const localKey=()=> 'yagobi.shop.first.'+B.key();
    const receipt=k=>liveShop().paid?.[k]?.[1]||0;
    let key='',history={},waiting=[],bus,observer,frame=0,started=0,career='',view='',fixture='',phase='';
    let sheetEvents, surface, summary, scored;
    const liveId=m=>m?.live&&!Y.mcOver(m)?[m.date,m.home,m.away].join('|'):'';
    const moment=m=>[m.period,m.hs,m.as].join('|');
    const views={dth:'now',ltb:'now',paper:'now',nxc:'now',scb:'market',troom:'trophy',nplate:'trophy',
      album:'cards',ccase:'cards',cback:'cards',cpack:'cards',dbg:'deck',big:'trophy'};
    const web=['ovpp','ovtop','ovgoal','ovfjc','ovchat','cap'];
    const awaitResult=()=>view==='game'&&S.eq('mcft')&&!get('mcft.'+S.eq('mcft'));
    function relevant(c){
      if(c==='mcft')return view==='game'&&Y.mcOver(data().liveMatch?.match);
      if(places[c]?.[0]==='pitch')return !!fixture&&view==='game';
      if(views[c])return view===views[c];
      return !/^(ovnick|ovpred|ovbadge|ovng|emote)$/.test(c)||view==='fans'||view==='game'&&!!fixture;
    }
    const load=()=>{try{return JSON.parse(localStorage.getItem(key))||{};}catch(_){return {};}};
    const save=()=>{try{localStorage.setItem(key,JSON.stringify(history));}catch(_){}};
    const fact=k=>history[k]?.receipt===receipt(k)?history[k]:null;
    const get=k=>fact(k)?.day?history[k]:null;
    const ourGoals=m=>Number((m.mineHome??(m.home===data().club))?m.hs:m.as);
    // An on-field event makes an item eligible, never proof that it appeared.
    function chance(){
      const keys=waiting.filter(a=>/^(ovfjc|ovgoal|flg|mctl|goal)$/.test(a.c)&&receipt(a.k)&&
        !fact(a.k)&&active(liveShop(),a.k)&&!gate(a.c,displayPrefs())&&!(a.c==='ovgoal'&&goalFirst()));
      if(!keys.length)return;
      history=load();
      for(const {k} of keys)if(!fact(k))history[k]={receipt:receipt(k),goal:true};
      save();
    }
    function counts(items){
      let eligible=0,shown=0,hidden=0;
      for(const i of items){
        if(!receipt(i.key))continue;
        if(i.gates.length&&!i.visible||i.cat==='ovgoal'&&i.ribbon){hidden++;continue;}
        if(get(i.key)){eligible++;shown++;}
        else if(fact(i.key)?.goal)eligible++;
      }
      return (eligible?'첫 표시 '+shown+'/'+eligible+'개':'조건 확인 대기')+(hidden?' · 표시 꺼짐 '+hidden+'개':'');
    }
    const record=k=>{const r=get(k);return r?'첫 표시 · '+r.day+' · '+r.label:'';};
    const current=()=>!root&&!X.isOpen()&&!document.hidden&&!X.noPay()&&!data().archive&&
      key===localKey()&&data().career===career&&Y.state.view===view&&fixture===liveId(data().liveMatch?.match);
    function jar(node){
      const id=S.eq('jar'), k='jar.'+id;
      if(!node||!id||get(k))return;
      requestAnimationFrame(()=>{
        if(root?.contains(node)&&!pending&&!document.hidden&&document.body.classList.contains('ysk-jar-'+id)&&
          document.getElementById('ovpCss')?.sheet&&inSight(node,true))finish(k,'jar',true);
      });
    }
    function finish(k,c,ledger=false){
      if((ledger?X.noPay()||key!==localKey():!current())||get(k)||!active(liveShop(),k)||!ledgerOwn(liveShop(),k))return;
      history=load();
      if(!get(k)){
        history[k]={receipt:receipt(k),day:ledgerDay().slice(0,10),label:places[c]?.[1]||placeOf(c,k),fresh:1};
        save();
      }
      waiting=waiting.filter(a=>a.k!==k);
      if(!waiting.length){
        if(fixture&&awaitResult()){
          stopScreen();stopOverlay();
        }else stop(true);
      }else {
        if(!waiting.some(a=>a.selector))stopScreen();
        if(!waiting.some(a=>!a.selector))stopOverlay();
      }
    }
    function inSight(el,ledger=false){
      if((!ledger&&el.closest('#ys2,#ysk-stage,#ysk-shop,.ovpv'))||el.closest('[hidden],[inert]')||!el.getClientRects().length)return false;
      if(el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;
      const r=el.getBoundingClientRect(), x=(Math.max(r.left,0)+Math.min(r.right,innerWidth))/2,
        y=(Math.max(r.top,0)+Math.min(r.bottom,innerHeight))/2;
      if(r.width<1||r.height<1||x<=0||y<=0||x>=innerWidth||y>=innerHeight)return false;
      const top=document.elementFromPoint(x,y);
      return top&&(el.contains(top)||top.contains(el));
    }
    // Only concrete, laid-out items may wait for a viewport intersection.
    // Absent items get another chance on navigation or a match event.
    function scan(){
      frame=0;
      if(!current())return stop();
      observer?.disconnect();observer=null;
      const outside=[];
      for(const {k,c,id,selector} of waiting){
        if(!selector||!relevant(c))continue;
        if(c!=='big'&&c!=='emote'&&(c==='frame'?!document.documentElement.classList.contains('cofr-'+id):!document.body.classList.contains('ysk-'+c+'-'+id)))continue;
        if(/^(sbst|mcst|mclt|mxp)$/.test(c)){
          const sheet=c!=='sbst'||/^(nmatch|poster|emblem|kit)$/.test(id)?'sh9Css':
            /^(wood|tape|dial|flip)$/.test(id)?'sh4Css':'ysWearCss';
          if(sheet){
            const link=document.getElementById(sheet);
            if(!link?.sheet){
              if(link){
                sheetEvents ||= new AbortController();
                link.addEventListener('load',queue,{once:true,signal:sheetEvents.signal});
              }
              continue;
            }
          }
        }
        const off=[];
        for(const el of document.querySelectorAll(selector)){
          if(el.closest('.view:not(.on),#ys2,#ysk-stage,#ysk-shop,.ovpv,[hidden],[inert]')||!el.getClientRects().length)continue;
          if(el.closest('#y5Match')&&getComputedStyle(el).getPropertyValue('--ys2-live').trim()!=='1')continue;
          if(c==='emote'&&!X.item(c,id)?.[3]?.some(msg=>el.textContent.endsWith(msg.slice(msg.indexOf(' ')+1))))continue;
          if(inSight(el)){finish(k,c);break;}
          const r=el.getBoundingClientRect();
          if(r.width&&r.height&&(r.right<=0||r.left>=innerWidth||r.bottom<=0||r.top>=innerHeight))off.push(el);
        }
        if(!get(k))outside.push(...off);
      }
      if(Y.mcOver(data().liveMatch?.match)){
        return stop(true);
      }
      if(!waiting.some(r=>r.selector))return stopScreen();
      if(outside.length&&typeof IntersectionObserver==='function'){
        observer=new IntersectionObserver((rows,source)=>{
          if(source!==observer)return;
          if(!current())return stop();
          if(rows.some(r=>!r.target.isConnected||r.isIntersecting&&r.intersectionRect.width>0&&r.intersectionRect.height>0))queue();
        });
        outside.forEach(el=>observer.observe(el));
      }
    }
    function queue(){
      if(!frame&&!document.hidden&&waiting.some(r=>r.selector))frame=requestAnimationFrame(scan);
    }
    // Existing WebViews publish display acknowledgements. Never count an
    // inferred goal, a test layout, or a slot covered by a separate item.
    function overlay(c){
      if(!current()||!fixture)return stop();
      const own=S.eq(c), set=S.eq('ovset');
      for(const a of waiting){
        if(a.c!==c&&a.c!=='ovset')continue;
        if(c==='ovgoal'&&goalFirst())continue;
        if(a.c==='ovset'){
          if(own||set!==a.id||readOpt('ovset')!==a.id||!(families.includes(set)?slots:classicSlots).includes(c))continue;
        }else if(own!==a.id||!(readOpt('ovparts')||'').split(' ').includes(c+'-'+a.id))continue;
        if(!gate(c,displayPrefs()))finish(a.k,c);
      }
    }
    function signal(e){
      const c=signals[e.key];
      if(!c||!e.newValue||e.storageArea!==localStorage)return;
      try{
        const v=JSON.parse(e.newValue), at=Number(v?.at||v), m=data().liveMatch?.match;
        if(!current()||!fixture)return stop();
        if(v.cancel||!(at>=started&&at<=Date.now()&&Date.now()-at<950))return;
        const mid=[m.date||'',m.home||'',m.away||''].join('|');
        if(v.mid&&v.mid!==mid||e.key.startsWith('yagobi.goalseq.')&&JSON.parse(v.key)[0]!==mid)return;
        if(c==='ovpp'&&!(v.h>0)||c==='cap'&&!v.t)return;
        overlay(c);
      }catch(_){}
    }
    function stopScreen(){
      observer?.disconnect();observer=null;
      sheetEvents?.abort();sheetEvents=null;
      surface?.removeEventListener('click',queue);surface=null;
      summary?.removeEventListener('click',queue);summary=null;
      if(frame)cancelAnimationFrame(frame);
      frame=0;
    }
    function stopOverlay(){
      bus?.close();bus=null;
      window.removeEventListener('storage',signal);
    }
    function stop(keepKickoff=false){
      stopScreen();stopOverlay();
      waiting=[];fixture='';phase='';
      S.shop2.wearEvent=null;
      if(keepKickoff!==true)S.shop2.nextKickoff=null;
      document.removeEventListener('visibilitychange',onVisibility);
    }
    function open(){
      stop();
      key=localKey();history=load();
      const fresh=Object.keys(history).filter(k=>get(k)?.fresh&&ledgerOwn(liveShop(),k));
      if(!fresh.length||data().archive||X.noPay())return '';
      fresh.forEach(k=>delete history[k].fresh);save();
      const k=fresh[0];
      return '첫 표시 · '+(X.item(...split(k))?.[1]||get(k).label)+(fresh.length>1?' 외 '+(fresh.length-1)+'개':'');
    }
    // Reuse the existing shop pulse for transitions only. No clock-driven
    // scans. Stop synchronously even if a final update still says live.
    function transition(d){
      const m=d.liveMatch?.match, next=liveId(m);
      if(root||document.hidden||d.archive||d.career!==career||key!==localKey())return stop();
      if(view!==Y.state.view||next!==fixture||X.noPay()){
        stop();
        if(!X.noPay())queueMicrotask(arm);
        return;
      }
      if(!next||!waiting.length)return;
      const now=moment(m);
      if(now!==phase){
        const n=ourGoals(m);
        if(view==='game'&&Number.isFinite(scored)&&n>scored)chance();
        scored=n;phase=now;queue();
      }
    }
    function onVisibility(){
      if(!document.hidden)return arm();
      stop();
      document.addEventListener('visibilitychange',onVisibility,{once:true});
    }
    function arm(){
      stop();
      if(root||X.isOpen()||data().archive||X.noPay()||!liveShop().eq)return;
      if(document.hidden){
        document.addEventListener('visibilitychange',onVisibility,{once:true});
        return;
      }
      career=data().career;key=localKey();history=load();started=Date.now();
      const m=data().liveMatch?.match;
      view=Y.state.view;fixture=liveId(m);phase=fixture?moment(m):'';
      const inMatch=fixture&&view==='game';
      scored=fixture?ourGoals(m):null;
      let needsGame=false;
      const p=displayPrefs();
      for(const k of wornKeys(liveShop())){
        if(get(k)||!ledgerOwn(liveShop(),k))continue;
        const [c,id]=split(k);
        const selector=/^(opn|cer)$/.test(c)&&/^[a-z0-9]+$/.test(id)?'.sn-ov.k-'+id:targets[k]||targets[c];
        if(selector){
          if(places[c]?.[0]==='pitch')needsGame=true;
          if(relevant(c))waiting.push({k,c,id,selector});
        }else if(c==='ovset'||web.includes(c)){
          needsGame=true;
          if(!inMatch)continue;
          const candidates=c==='ovset'?(families.includes(id)?slots:classicSlots).filter(x=>!S.eq(x)):[c];
          if(candidates.some(x=>web.includes(x)&&!(x==='ovgoal'&&goalFirst())&&!gate(x,p)))waiting.push({k,c,id});
        }
      }
      // A dormant callback can re-arm at the next kick-off in the same view.
      if(needsGame&&view==='game'&&!fixture)S.shop2.nextKickoff=arm;
      if(fixture&&(waiting.length||awaitResult()))S.shop2.wearEvent=transition;
      if(waiting.length||S.shop2.wearEvent)document.addEventListener('visibilitychange',onVisibility);
      if(inMatch&&S.eq('sbst'))Y.mods.shopx?.scoreWear?.(m);
      if(waiting.some(r=>r.selector)){
        if(!Y.mcOver(m)&&/^(game|cards|deck|fans|market|trophy)$/.test(view)){
          surface=document.getElementById('view-'+view);
          surface?.addEventListener('click',queue);
          if(inMatch){
            summary=document.getElementById('y5Match');
            summary?.addEventListener('click',queue);
          }
        }
        queue();
      }
      if(waiting.some(r=>!r.selector)){
        window.addEventListener('storage',signal);
        try{
          bus=new BroadcastChannel('yagobi.autoarrange.v1');
          bus.onmessage=({data:b})=>{
            if(b?.w>0&&b.h>0&&!b.drag&&['gs','chat'].includes(b.k))overlay(b.k==='gs'?'ovtop':'ovchat');
          };
        }catch(_){}
      }
    }
    function status(i){
      if(record(i.key))return record(i.key);
      if(i.cat==='ovgoal'&&i.ribbon)return '골 알림 띠 우선';
      if(i.gates.length&&!i.visible)return '표시 꺼짐';
      if(fact(i.key)?.goal)return '우리 팀 득점 · 첫 표시 미확인';
      const m=data().liveMatch?.match;
      if(Y.mcOver(m)&&/^(ovfjc|ovgoal|flg|mctl|horn|gpack)$/.test(i.cat)){
        const n=(m.mineHome??(m.home===data().club))?m.hs:m.as;
        if(n===0||n==='0')return '조건이 없었음 · 우리 팀 무득점';
      }
      return i.gates.length?'일부 표시 꺼짐':'';
    }
    window.addEventListener('yagobi:skins',arm);
    window.addEventListener('yagobi:view',arm);
    window.addEventListener('pagehide',()=>stop());
    window.addEventListener('pageshow',arm);
    return {open,arm,record,status,jar,counts};
  })();
  feature.guide=i=>{
    const c=i.cat;
    i.motion=c==='horn'?'소리':/^(opn|cer|ovwh|goal|ovgoal|ovko|ovcard|ovsub|htb|bmi|ovother|ovrank)$/.test(c)?'순간':
      /^(bg|flow|ovchat)\.(aurora|galaxy|rain|snow|laser|led)$/.test(i.key)?'지속':/^(q15|scb|engr)$/.test(c)?'확인 필요':'정지';
    i.info=i.info||(c==='voice'&&i.own?'문장 표현만 바뀌어요.':hints[c])||'';
    if(c==='horn')i.info='듣기를 누르면 한 번만 재생해요.';
    if(!i.own&&!X.noPay()&&i.req&&!X.reqOk(i.req)){
      const conditions={dec:'12월 한정',boxing:'12월 20일 ~ 1월 3일',trophy:'우승 기록 필요',final:'결승전 날',euro:'유럽 대회 경기 날',m50:'정산 50경기',bigday:'한 경기 수입 1,000 Y 이상',s3:'3시즌 달성'};
      i.blocked=conditions[i.req]||(/^sea:/.test(i.req)?'판매가 끝난 시즌판':i.blocked);
    }
    if(document.body.classList.contains('ysk-lite')&&i.motion!=='정지')i.info+=' 가볍게 모드에서 일부 효과 생략';
    if(feature.cosmetic)feature.cosmetic(i);
    guide(i);
    i.desc=String(i.desc||'').replace(/●\s*0\b(?:\s*\(늘 정지\))?/g,'움직임 없음');
  };
  feature.controls=i=>{
    if(i.cat==='horn')return cmd('listen',i.id,isSilent()?'효과음 꺼짐':stopDemo?'듣기 중지':'미리 듣기');
    if(i.cat==='voice'&&!i.own&&!i.blocked)return liveShop().tried?.[i.id]?'<p>체험 사용 완료</p>':cmd('trial',i.id,'3경기 체험 시작');
    return '';
  };
  feature.controlsAction=(op,id)=>{
    if(op==='listen'){
      if(isSilent()){notify('효과음이 꺼져 있어요.');return true;}
      stopDemo=X.demo('horn',id);draw();return true;
    }
    if(op==='trial'){
      pending={title:'3경기 체험을 시작할까요?',button:'체험 시작',done:'3경기 체험을 시작했어요.',
        html:'<p>지금부터 문체 체험 기록을 남겨요. 코인은 쓰지 않아요.</p>',
        run:()=>{
          const token='yagobi.tonetrial', prev=localStorage.getItem(token);
          if(prev&&JSON.parse(prev).left>0)return false;
          try{localStorage.setItem(token,JSON.stringify({tone:id,left:3}));}catch(_){return false;}
          const ok=tx(s=>{if(s.tried?.[id]||s.own['voice.'+id])return false;(s.tried||(s.tried={}))[id]=Date.now();},false);
          if(!ok){if(prev===null)localStorage.removeItem(token);else localStorage.setItem(token,prev);}
          return ok;
        }};
      draw();return true;
    }
    return false;
  };


  // One-use records, lifetime displays and explicitly saved looks. All picks are local to this panel.
  const special = (() => {
    let picks = Object.create(null), scope = '', draft = '', replace = '';
    const proofs = new WeakMap();
    const labels = { rem:'선수 카드', gold:'달성한 업적', frame:'지난 경기 기록', statue:'선수' };
    const modes = { n:'평소', b:'빅매치', a:'원정' };
    const switches = { derby:'더비', final:'결승 · 준결승', stake:'우승 · 승격 · 잔류', top:'상위권 맞대결' };
    const text = v => esc(String(v == null ? '' : v));
    const panel = html => '<section class="ys2-sp">'+html+'</section>';
    const line = html => '<div class="ys2-sp-row">'+html+'</div>';
    const tip = value => '<small>'+text(value)+'</small>';
    const button = (action, value, caption, on) => '<button type="button" data-do="'+action+'" data-val="'+text(value)+'"'+
      (on==null?'':' aria-pressed="'+!!on+'"')+'>'+text(caption)+'</button>';
    const data = () => (Y.state && Y.state.data) || {};
    const target = s => (((s.x3 || {}).tg || {})[Z.ck() || '_'] || {});
    const writeTarget = s => {
      const x = s.x3 || (s.x3 = {}), t = x.tg || (x.tg = {}), ck = Z.ck() || '_';
      return t[ck] || (t[ck] = {});
    };
    function close(){
      picks = Object.create(null);
      draft = scope = replace = '';
    }
    function pick(key){
      const id = JSON.stringify([B.key(), Z.ck(), data().club, data().season, data().gameDate]);
      if (id !== scope) { close(); scope = id; }
      return picks[key] || '';
    }
    function ticket(t){
      const key=String(t.id)+'|'+(t.at||0);
      const day=String(t.id).replace(/^pre\|/,'').slice(0,10);
      const n=+t.n||t.legs?.length||0, o=(+t.odds||0).toFixed(2), w=Math.round((t.win||0)/X.CUR.per);
      return {key,day,n,o,w,name:day+' · '+n+'경기 · ×'+o+' · 이익 '+fmt(w)};
    }
    function records(id, s){
      const d = data(), t = target(s), rows = [], seen = new Set();
      const add = (key,name,src) => {
        key = String(key || '');
        if (!key || seen.has(key)) return;
        seen.add(key); rows.push({key,name,src});
      };
      const omit = t[id];
      if (Array.isArray(omit)) omit.forEach(v => seen.add(id==='frame'?String(v?.id||v).replace(/\|$/,'|0'):String(v)));
      try {
        if (id === 'statue') (d.squad || []).forEach(p => {
          if (p && p.name) add((p.id||0)+'|'+p.name, p.name+(p.apps?' · '+p.apps+'경기':''), {id:p.id,n:p.name});
        });
        if (id === 'statue' || id === 'rem') {
          const c = Y.cardsAll && Y.cardsAll(d);
          ((c && c.list) || []).forEach(v => {
            if (!v) return;
            if (id === 'statue') {
              if (v.t === 'bye' && v.n) add((v.id||0)+'|'+v.n, v.n+' · 은퇴', v);
            } else {
              const type = (Y.CARD_T || {})[v.t] || {};
              add(v.k, [v.n || '카드', type.ko || v.t, v.sea].filter(Boolean).join(' · '), v);
            }
          });
        }
        if (id === 'gold') ((Y.yAchGot && Y.yAchGot(d)) || []).forEach(a => {
          if (a) add(a.id, [a.name,a.cat].filter(Boolean).join(' · '),a);
        });
        if (id === 'frame') (s.ttLog || []).concat(s.toto && s.toto.done ? [s.toto] : []).forEach(t => {
          if (!t || !t.id || t.res !== 'w') return;
          const item=ticket(t);
          add(item.key,item.name,t);
        });
      } catch (_) { /* Optional player and achievement modules may not have registered. */ }
      return rows;
    }
    // No verified newspaper/chant consumers in this bundle. Existing reservations still reach fcUse.
    const verified = { paper:false, chant:false };
    function reserve(i, s = X.shop() || {}){
      if (!i || (i.cat !== 'use' && i.cat !== 'big')) return '';
      const id = i.id, q = (s.x3 || {}).q || {};
      if (i.cat === 'use') {
        if (q[id]) return '다음 경기 예약 중';
        if (id === 'evt') return '신규 판매 중지';
        if (id === 'paper' || id === 'chant') return verified[id] ? '' : '적용 확인 전 · 판매 보류';
        if (!/^(rem|gold|frame)$/.test(id)) return '대상 확인 필요';
      }
      const value = pick(i.key);
      if (i.key === 'big.stand') return value ? '' : '응원석 이름을 정해 주세요';
      if (!labels[id]) return '';
      if (!value) return labels[id]+' 선택 필요';
      return records(id,s).some(r => r.key === value) ? '' : '이미 적용했거나 대상이 바뀌었어요';
    }
    function choose(i, s){
      const value = pick(i.key), id = i.id, t = target(s), x = s.x3 || {};
      let html = '';
      if (i.cat === 'use') {
        const done = (x.done || {})[id], q = (x.q || {})[id];
        html += '<strong>'+(labels[id] ? '이 기록 한 건에만 적용' : '다음 경기 한 번')+'</strong>';
        if (q) html += tip('다음 경기 예약 중 · 벗어도 취소되지 않아요.');
        else if (done) html += tip('사용 완료 · '+String(done.mk || '').split('|')[0]);
        if (Array.isArray(t[id]) && t[id].length) html += tip('적용한 기록 '+t[id].length+'건 · 이미 적용한 기록은 제외해요.');
        if (!labels[id] && !q) html += tip(reserve(i,s));
      }
      if (i.key === 'big.stand') {
        if (t.stand) html += tip('저장한 이름 · '+t.stand);
        html += '<label>응원석 이름 · 최대 12자<input type="text" data-do="sp-name" data-val="big.stand" maxlength="12" value="'+
          text(draft || value || t.stand || '')+'" autocomplete="off" placeholder="이름 입력"></label>'+
          line(button('sp-accept',i.key,'이 이름 선택')+(value?'<b>'+text(value)+' 스탠드</b>':''));
      } else if (labels[id]) {
        const list = records(id,s);
        if(id==='frame')html+=tip('액자로 만들 수 있는 적중 티켓 '+list.length+'건 · 완료된 YagoBet 적중 내역만 가능해요.');
        if (id === 'statue' && t.statue) html += tip('저장한 선수 · '+t.statue.n);
        html += list.length ? '<label>'+labels[id]+'<select data-do="sp-choose" data-val="'+text(i.key)+'"><option value="">고르기</option>'+
          list.map(o => '<option value="'+text(o.key)+'"'+(o.key===value?' selected':'')+'>'+text(id==='frame'?o.name.replace(/^\d\d(\d\d)-/,'$1.').replace('-','.').replace('이익 ','+'):o.name)+'</option>').join('')+'</select></label>' :
          tip(id==='frame'?'아직 적중한 티켓이 없거나 이미 액자로 만들었어요. 다음 골 적중은 제외돼요.':'지금 선택할 수 있는 대상이 없어요.');
        const selected = list.find(o => o.key===value);
        if(selected&&id==='frame')i.ticket=ticket(selected.src);
        if(selected&&/^(rem|gold)$/.test(id)){
          html+='<div class="ys2-finishes"><div>원본<b>'+text(selected.name)+'</b></div><div class="'+id+'">'+
            (id==='rem'?'은박':'금박')+' 예시<b>'+text(selected.name)+'</b></div></div>'+tip('선택한 기록의 장식만 바뀌어요.');
        }else if (selected) html += '<b>'+text(selected.name)+'</b>'+tip(({
          rem:'원래 표면 → 은박 마감 · 기록 유지',gold:'기본 메달 → 금박 메달',frame:'기록실 → 트로피룸 액자',statue:'트로피룸에 이 선수 동상 전시'
        })[id]);
      }
      if (i.cat === 'big' && i.own && value && !reserve(i,s)) html += line(button('sp-edit',i.key,'저장하기 · 무료'));
      return html;
    }
    function confirm(i){
      if (!i || !/^(big|use)$/.test(i.cat)) return '';
      const v = pick(i.key), r = labels[i.id] && records(i.id,X.shop()).find(o=>o.key===v);
      if(i.key==='use.frame'&&r)i.ticket=ticket(r.src);
      if (i.cat==='use') proofs.set(i,JSON.stringify([ledgerStamp(X.shop()),i.key,v,price(i.key),r && r.name]));
      const name = r ? r.name : i.id === 'stand' ? v+' 스탠드' : i.name;
      return panel('<strong>'+text(name)+'</strong>'+tip(i.cat==='big'?'영구 소장 · 언제든 표시를 끌 수 있어요.':
        labels[i.id]?'선택한 한 건에 즉시 적용해요. 취소할 수 없어요.':'다음 경기 한 번 · 예약 후 취소할 수 없어요.'));
    }
    function log(s, key, raw, name){
      const x = s.x3 || (s.x3 = {}), rows = x.log || (x.log = []);
      rows.unshift({k:key,pr:raw,at:Date.now(),nm:name});
      if (rows.length>40) rows.length = 40;
    }
    function mutate(s,key){
      if (!/^big\./.test(key)) return true;
      const v = pick(key);
      if (key === 'big.stand') {
        if (!v) return false;
        writeTarget(s).stand = v;
      } else if (key === 'big.statue') {
        const row = records('statue',s).find(o => o.key===v);
        if (!row) return false;
        const d = data();
        writeTarget(s).statue = {id:+row.src.id||0,n:row.src.n,c:d.club||'',s:String(d.season||'')};
      }
      if (s.x3 && s.x3.goal === key) delete s.x3.goal;
      return true;
    }
    function consume(i){
      if (X.noPay() || !i || i.cat !== 'use' || i.blocked || reserve(i)) return false;
      const key = i.key, id = i.id, v = pick(key), raw = price(key)*X.CUR.per;
      if (key !== 'use.'+id || !Number.isSafeInteger(raw) || raw<=0) return false;
      const ok = tx(s => {
        if (reserve(i,s) || price(key)*X.CUR.per !== raw || !(s.earned - (s.spent||0) >= raw)) return false;
        const row = labels[id] && records(id,s).find(o=>o.key===v);
        if (proofs.get(i)!==JSON.stringify([ledgerStamp(s),key,v,price(key),row && row.name])) return false;
        const x = s.x3 || (s.x3 = {});
        let nm = i.name;
        if (verified[id]) {
          (x.q || (x.q={}))[id] = {at:Date.now(),v:''};
        } else {
          if (!row) return false;
          const t = writeTarget(s), list = t[id] || (t[id]=[]), h = row.src;
          if (id==='frame') {
            const {day,n,o,w}=ticket(h);
            list.unshift({id:v,day,n,o,w});
          }
          else list.unshift(id==='gold' ? h.id : h.k);
          nm += ' · '+row.name;
        }
        log(s,key,raw,nm);
        s.spent = (+s.spent||0)+raw;
        if (s.wish) delete s.wish[key];
        return true;
      });
      if (ok) {
        delete picks[key];
        proofs.delete(i);
        if (id==='frame') try { if (Y.ybet && Y.ybet.pin) Y.ybet.pin(v); } catch (_) {}
      }
      return ok;
    }
    // Use the original thresholds. Paid skips and paid branch flags are evidence, never edit them.
    const missions = [
      [['m',3,'경기'],['w',2,'승리'],['g',5,'골']],
      [['m',10,'경기'],['cs',3,'무실점'],['aw',3,'원정 승리'],['late',1,'90분 이후 결승골']],
      [['m',25,'경기'],['w',12,'승리'],['cb',1,'역전승'],['big',3,'3골 이상 경기']]
    ];
    const options = {
      trim:[[1,'기본'],[2,'금테'],[3,'이중 금테']],
      ctr:[[1,'카운터 켜기'],[0,'끄기']],
      br:[['a','전광판'],['b','빈티지 중계']],
      chr:[['','기본'],['gray','흑백'],['gold','황금'],['night','한밤']]
    };
    const progress = (s,key) => ((s.lvx || {}).sk || {})[key] || {};
    function level(r){
      let n = 1;
      while (n<4 && (r.buy>=n+1 || missions[n-1].some(([field,goal])=>r[field]>=goal))) n++;
      return n;
    }
    function styleOptions(i,s){
      if (!i.own || i.id==='base') return '';
      const buttons = (type,on) => line(options[type].map(([v,n])=>button('sp-level',i.key+'|'+type+'|'+v,n,v===on)).join(''));
      if (Z.LV.includes(i.cat)) {
        const paid = ((s.x3||{}).lv||{})[i.key], chosen = (s.shop2Trim||{})[i.key];
        return '<strong>테두리 · 무료</strong>'+buttons('trim',+(chosen||paid||1));
      }
      if (i.cat!=='sbst') return '';
      const r = progress(s,i.key), n = level(r);
      let h = '<strong>Lv.'+n+' · 경기로 여는 꾸미기</strong>';
      if (n<4) h += tip('다음 단계 · 하나만 달성해도 돼요.')+
        tip(missions[n-1].map(([f,g,label])=>label+' '+(r[f]||0)+'/'+g).join('　'));
      if (n>=2) h += buttons('ctr', r.ctr===0 ? 0 : 1);
      if (n>=3) h += tip('연출 갈래 · 무료')+buttons('br',r.br);
      if (n>=4) h += tip('색 선택 · 무료')+buttons('chr',r.chr||'');
      return h;
    }
    function setLevel(value){
      const [key,type,v] = value.split('|'), [c,id] = key.split('.');
      if (!Object.prototype.hasOwnProperty.call(options,type)) return false;
      const opt = options[type].find(([x])=>String(x)===v);
      if (!opt || !X.item(c,id) || id==='base') return false;
      return tx(s => {
        if (!X.own(c,id)) return false;
        if (type==='trim') {
          if (!Z.LV.includes(c)) return false;
          (s.shop2Trim || (s.shop2Trim={}))[key] = opt[0];
        } else {
          const r = progress(s,key);
          if (c!=='sbst' || level(r)<({ctr:2,br:3,chr:4})[type]) return false;
          r[type] = opt[0];
        }
        return true;
      });
    }
    function extra(i){
      if (!i) return '';
      const s = X.shop() || {};
      let h = (i.cat==='big' || i.cat==='use') ? choose(i,s) : styleOptions(i,s);
      if (i.cat==='emote') {
        const it = X.item(i.cat,i.id);
        if (it && Array.isArray(it[3])) h += '<strong>문구 전체</strong>'+it[3].map(t=>tip(t)).join('');
      }
      if (i.cat==='title') {
        const r = X.titleRows().find(t=>t.id===i.id);
        if (r) h += tip(r.own ? '기록실과 같은 칭호 · 벗으면 감독' : r.need || '기록실 보상');
      }
      return h ? panel(h) : '';
    }
    const initialLooks = () => ({cur:'',L:{n:null,b:null,a:null},auto:{derby:1,final:1,stake:1,top:0},back:1});
    function looks(s){
      const l = s.looks && s.looks.L ? s.looks : initialLooks();
      const cards = Object.keys(modes).map((k,idx)=>{
        const o = l.L[k], current = o && l.cur===k && !s.shop2Detached;
        const names = Object.entries(o && o.eq || {}).filter(([,id])=>id && id!=='base').map(([c,id])=>{
          const it = X.item(c,id), g = X.cat(c);
          if (!it || !g || g.multi || /^(ptdeco|ptknit|pfin|gear|boost)$/.test(c)) return '';
          return it[1]+(X.own(c,id)?'':' → 기본');
        }).filter(Boolean);
        const actions = replace===k && o ?
          tip('저장한 차림을 지금 차림으로 바꿀까요?')+line(button('sp-save',k,'덮어쓰기')+button('sp-cancel',k,'취소')) :
          line((o?button('sp-load',k,'입기'):'')+button(o?'sp-replace':'sp-save',k,'지금 차림 저장'));
        return panel('<strong>'+modes[k]+(current?' · 선택됨':'')+'</strong>'+tip('Alt + '+(idx+1))+
          tip(o?(names.join(' · ')||'기본 차림'):'아직 저장한 차림이 없어요.')+actions);
      }).join('');
      return '<h2>저장한 룩</h2>'+tip('직접 저장할 때만 바뀌어요. 동시에 여러 개 쓰는 꾸미기와 마을은 현재 설정을 유지해요.')+
        '<div class="ys2-sp-grid">'+cards+'</div>'+panel('<strong>빅매치 룩 자동 전환</strong>'+tip('빅매치 룩을 저장한 뒤 조건을 골라 주세요.')+
          line(Object.entries(switches).map(([k,n])=>button('sp-auto',k,n+' · '+((l.auto||{})[k]?'켬':'끔'),(l.auto||{})[k])).join('')+
          button('sp-auto','back','경기 뒤 복귀 · '+(l.back?'켬':'끔'),l.back)));
    }
    function editLook(action,k){
      if (!X.lookLoad || !X.lookStore) return false;
      const ok = tx(s=>{
        const l = s.looks && s.looks.L ? s.looks : (s.looks = initialLooks());
        l.auto = l.auto || initialLooks().auto;
        if (action==='sp-auto') {
          if (k==='back') l.back = l.back ? 0 : 1;
          else if (Object.prototype.hasOwnProperty.call(switches,k)) l.auto[k] = l.auto[k] ? 0 : 1;
          else return false;
          return true;
        }
        if (!Object.prototype.hasOwnProperty.call(modes,k)) return false;
        if (action==='sp-save') return (!l.L[k] || replace===k) && X.lookStore(s,l,k);
        l.tmp = 0;
        return action==='sp-load' && X.lookLoad(s,l,k);
      },action==='sp-load');
      if (ok && action==='sp-load') forgetUndo();
      return ok;
    }
    function titles(){
      if (X.dexRows) X.dexRows();
      const list = X.titleRows().filter(t=>t.id!=='base' && (t.id!=='myst'||t.own));
      const on = list.find(t=>t.own && t.on);
      list.sort((a,b)=>Number(b.own)-Number(a.own));
      return '<h2>감독 칭호 · '+text(on ? on.name : '감독')+'</h2>'+tip('기록실과 도감에서 무료로 받아요. 한 번 더 누르면 감독으로 돌아가요.')+
        '<div class="ys2-sp-grid">'+list.map(t=>panel('<strong>'+text(t.name)+'</strong>'+
          (t.own ? button('pick','title.'+t.id,t.on?'입는 중 · 벗기':'입기',t.on) :
           tip(t.need || '기록실 보상')+(t.goal ? tip(t.v+' / '+t.goal) : '')))).join('')+'</div>';
    }
    function dex(){
      if (!X.dexRows) return panel(tip('도감을 불러오는 중이에요.'));
      const rows = X.dexRows(), sum = n => rows.reduce((a,r)=>a+r.count[n],0);
      const n = sum(0), total = sum(1);
      const reward = id=>{
        const it = X.item('title',id);
        return it ? tip(it[1]+(X.own('title',id)?' · 받음':'')) : '';
      };
      return '<h2>도감 · '+n+' / '+total+'</h2>'+line(button('sp-rewards','','완성한 칭호 받기')+button('go','wish','찜 목록'))+tip('지금 모을 수 있는 상품 기준이에요. 지난 시즌과 판매 보류 상품은 제외해요.')+
        '<div class="ys2-sp-grid">'+[25,50,75,100].map(p=>panel('<strong>'+p+'%</strong>'+reward('dx'+p))).join('')+'</div>'+
        '<div class="ys2-sp-grid">'+rows.map(r=>panel('<strong>'+text(r.name)+'</strong>'+line('<b>'+r.count[0]+' / '+r.count[1]+'</b>'+
        '<progress aria-label="'+text(r.name)+'" value="'+r.count[0]+'" max="'+r.count[1]+'"></progress>')+reward('dx_'+r.cat)+(r.count[0]<r.count[1]&&places[r.cat]?button('collect',r.cat,'미보유 보기'):''))).join('')+'</div>';
    }
    function custom(mode){
      if (mode==='looks') return looks(X.shop()||{});
      if (mode==='titles') return titles();
      if (mode==='dex') return dex();
      return '';
    }
    function handle(action,value,node,event){
      if (!action.startsWith('sp-')) return false;
      if (typeof pending!=='undefined' && pending) return true;
      pick('');
      if (action==='sp-rewards') {
        const count = X.dexClaim && X.dexClaim();
        notify(count ? '칭호 '+count+'개를 받았어요.' : count===0 ? '모든 보상을 확인했어요.' : '지급을 확인할 수 없어요.');
        return true;
      }
      if (action==='sp-name') { draft = node.value; return true; }
      if (action==='sp-choose') {
        if (event && event.type!=='change') return true;
        picks[value] = node.value;
      } else if (action==='sp-accept') {
        const field = node.closest('.ys2-sp').querySelector('input');
        draft = String(field.value).replace(/[<>"'\x60]/g,'').trim().replace(/\s+/g,' ').slice(0,12);
        picks['big.stand'] = draft;
        if (!draft) notify('이름을 입력해 주세요.');
      } else if (action==='sp-replace') replace = value;
      else if (action==='sp-cancel') replace = '';
      else {
        let ok = false;
        if (action==='sp-level') ok = setLevel(value);
        else if (action==='sp-edit' && /^big\.(stand|statue)$/.test(value)) {
          ok = tx(s => X.own('big',value.slice(4)) && mutate(s,value));
          if (ok) { delete picks[value]; draft = ''; }
        } else ok = editLook(action,value);
        replace = '';
        if (!ok) { notify('저장하지 못했어요. 다시 확인해 주세요.'); return true; }
      }
      draw();
      return true;
    }
    return {extra,custom,handle,reserve,mutate,confirm,consume,close};
  })();


  feature.cosmetic=i=>{
    const row=X.item(i.cat,i.id);
    if(!row?.shop2New)return;
    i.isNew=true;
    i.desc=X.sh4?.[i.key]||i.desc;
    if(i.key==='album.index'){
      i.desc='짙은 청록색 표지에 포지션별 색인을 인쇄했어요.';
      i.location='클럽하우스 · 시즌 앨범';
    }
    if(i.key==='ovchat.sidelight'||i.key==='cap.rule')i.info='웹 전용 · 해당 창을 켜야 보여요.';
  };

})();
