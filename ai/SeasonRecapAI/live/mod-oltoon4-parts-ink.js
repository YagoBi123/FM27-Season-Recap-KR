// Touchline • original, wordless vector plates for the newspaper reader.
// No URLs, markup or dialogue from a stored episode enter the drawing language.
(function (Y) {
  'use strict';
  const ids={
    bg:['bench','touchline','goal','stands','locker','press','office','training','tactics','rain','tunnel','street','cafe','bus','stadium','home'],
    cam:['wide','mid','close','over'], who:['manager','player','coach','agent','fan','reporter'],
    expr:['calm','joy','shock','anger','worry','smug','sad','laugh','focus','proud'],
    pose:['rest','point','shrug','cross','cheer','think','wave','run','gasp','offer'],
    side:['left','right'],
    props:['ball','flag','cup','clock','whistle','contract','mic','board','boots','gloves','bottle','camera','cone','ticket','scarf','phone'],
    fx:['none','speed','shock','spark','sweat','gloom','heart','confetti','wind','light']
  };
  Object.values(ids).forEach(Object.freeze);
  Object.freeze(ids);
  let serial=0;
  const ink='#211923', white='#fff9e8', gold='#ffcd56', hot='#ed4841', shade='#291728', none='none';
  const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const paint=(c,w,k)=>' fill="'+c+'" stroke="'+(w?k:none)+'" stroke-width="'+w+'"';
  const p=(d,c=ink,w=0,k=ink)=>'<path d="'+d+'"'+paint(c,w,k)+'/>';
  const pen=(d,w=2,k=ink)=>p(d,none,w,k);
  const r=(x,y,a,b,c,w=0,u=0,k=ink)=>'<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" rx="'+u+'"'+paint(c,w,k)+'/>';
  const e=(x,y,a,b,c,w=0,k=ink)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"'+paint(c,w,k)+'/>';
  const g=(t,s,o=1)=>'<g transform="'+t+'" opacity="'+o+'">'+s+'</g>';
  const at=(x,y,s,a=1,b=a,d=0)=>g('translate('+x+' '+y+') rotate('+d+') scale('+a+' '+b+')',s);
  const tint=(s,o=.3)=>g('',s,o);
  const wash=(d,o=.32)=>tint(p(d,shade),o);
  const rim=(d,w=2.5)=>tint(pen(d,w,'#fff7cb'),.82);
  const glint=(x,y,a,c=white)=>at(x,y,p('M0 -19Q2 -2 12 0Q2 1 0 19Q-2 1 -12 0Q-2 -2 0 -19',c,1.5),a);
  const ticks=(x,y,n,h=8,k=ink)=>tint(at(x,y,pen(times(n,i=>'M'+i*3+' 0l-3 '+(h-i*.46)),1.2,k)),.57);
  function gradient(tag,name,colors){
    return '<'+tag+' id="@'+name+'" '+(tag==='linearGradient'?'x2="0" y2="1"':'')+'>'+
      times(colors.length,i=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+colors[i]+'"/>')+'</'+tag+'>';
  }
  const grad=(name,...colors)=>gradient('linearGradient',name,colors);
  const pat=(name,w,h,content)=>'<pattern id="@'+name+'" width="'+w+'" height="'+h+'" patternUnits="userSpaceOnUse">'+content+'</pattern>';
  const fill=name=>'url(#@'+name+')';
  const dot=fill('dot'), hatch=fill('hatch'), brass=fill('brass'), glass=fill('glass');
  function plates(kit){
    const crowd=times(3,j=>times(8,i=>{
      const x=i*16+5+j%2*7,y=9+j*15+(i*7+j*5)%4,red=(i+j*5)%3;
      return at(x,y,p('M-8 15Q-8 -1 0 1Q9 0 8 15',red?'#394054':kit,1.4)+e(0,0,5,6,ink)+e(.5,1.7,3.8,3.9,(i+j)%4?'#ebba96':'#ae7050')+
        e(1,3,1.6,1.5,ink)+(red===1?pen('M-6 6L2 9 7 6M-5 -3Q2 -6 5 -3',3,kit)+pen('M-3 7l2 1M4 8l1 -1',3,white):''));
    }));
    return '<defs>'+
      grad('sky','#3c7898','#a7dcd6','#ffedb5')+grad('dusk','#31324c','#e18078','#ffe2a2')+
      grad('night','#112337','#296171','#efb99c')+grad('grass','#619147','#adc555','#557539')+
      grad('brass','#fffada','#f6a82f','#ae5326','#ffe67b')+grad('glass','#223752','#488292','#ffcca0')+
      grad('wood','#b26a43','#6d3d34')+grad('room','#493342','#ad7155','#ffd08f')+
      gradient('radialGradient','aura',['#fffef3','#fff7a8','#ffce6500'])+
      pat('dot',6,6,e(1,1,.95,.95,ink)+e(4,4,.95,.95,ink))+
      pat('hatch',6,6,pen('M-1 2L2 -1M-1 8L8 -1M5 8L8 5',1,ink))+
      pat('crowd',128,45,r(0,0,128,45,ink)+crowd)+
      pat('net',24,24,pen('M0 12L12 0 24 12 12 24Z',1.7,white)+e(12,0,2,2,white))+
      pat('brick',48,24,pen('M0 0H48M0 12H48M0 0V12M24 12V24',1.3,'#e6ad76'))+
      pat('rain',73,96,pen('M17 5L8 36M53 18L49 32M33 55L25 85M66 75L61 94M8 63L6 70',1.6,'#daefff'))+
      pat('fence',23,30,pen('M1 0V30M0 3H23',3,'#495565')+pen('M4 0V30',1.3,white))+
      '</defs>';
  }
  // Head at (0,0). All facial features are drawn in three-quarter view.
  const skins=['#ffbf8a','#ffc992','#aa6746','#e7aa77','#c27c4f','#f1ab78'];
  const hairs=['#2b2533','#af4423','#3f3939','#595159','#4c251d','#502a38'];
  const hairLight=['#6e596b','#ff9247','#989295','#afa598','#985334','#aa5a52'];
  function hair(i,kit,back){
    const c=hairs[i],v=hairLight[i];
    if(i===3) return back?e(0,-6,67,70,skins[i],4)+ticks(-53,12,7,10):pen('M-49 -38q10 -18 32 -17M-43 -34q7 -10 21 -12',1.4,'#865344')+rim('M15 -65Q45 -61 53 -36',4);
    if(i===4) return p('M-71 -4Q-76 -80 -13 -85Q61 -96 73 -22L38 -30L20 -23L-20 -8L-52 19Z',c,4)+
      e(-24,-84,20,16,white,4)+p('M-73 -15Q-87 -79 -25 -82Q54 -97 71 -38L75 -27Z',kit,4)+
      pen('M-55 -26Q-59 -65 -30 -78M-33 -30Q-36 -65 -21 -78M-15 -31Q-12 -74 -8 -78M6 -33Q6 -68 4 -77M32 -35Q28 -66 14 -74M54 -32Q48 -54 30 -69',2)+
      p('M-76 5L-78 -22Q-12 -54 72 -39L77 -13Q-8 -27 -76 5Z',white,4)+pen('M-75 -9Q-14 -39 72 -26',7,kit)+
      wash('M-76 4L-77 -21Q-72 -61 -47 -68L-42 -34L-27 -38L-43 -29L-38 -9Z')+rim('M-66 -50Q-49 -87 -3 -80');
    if(i===2) return p('M-64 11Q-87 -58 -37 -74Q34 -103 65 -45L68 -16L49 -33L8 -40L-36 -24L-50 9Z',c,4)+
      at(-4,-29,times(15,j=>e(59*Math.cos((j+1)*.205),-42*Math.sin((j+1)*.205),9,10,c)))+
      pen('M-55 -46q-2 -10 10 -8q-1 -10 10 -9M-24 -58q3 -12 13 -7q6 -10 16 -3M23 -64q11 -5 14 6q11 -2 14 7',2.5,v)+
      pen('M-42 -39q3 -9 12 -4q8 -11 15 -5M4 -51q6 -8 14 -3q10 -6 17 6M36 -44q8 -6 15 4',2.1,ink)+
      p('M-69 -33Q-49 -25 -40 -34L-48 8L-60 5Z',v)+ticks(-63,-17,6,11)+rim('M-64 -48Q-42 -85 0 -76');
    if(i===1) return p('M-63 37Q-88 31 -76 5Q-105 9 -77 -27Q-97 -58 -58 -57Q-64 -81 -20 -72Q-33 -95 -3 -82Q21 -107 39 -77Q75 -92 63 -58Q105 -54 78 -29Q92 -8 62 3Q70 -14 51 -29Q56 -19 43 -12Q44 -40 25 -44Q32 -22 7 -14Q18 -32 3 -41Q-7 -14 -30 -19L-47 9L-58 7Z',c,4)+
      p('M-71 25Q-83 9 -62 -7Q-86 1 -78 -20Q-61 -6 -41 -30Q-43 -13 -9 -31Q-22 -17 -30 -19L-45 9L-57 9ZM6 -53Q23 -45 11 -20Q17 -38 0 -39Z','#722a23')+
      pen('M-54 -22Q-77 -24 -64 -51M-71 -45Q-68 -65 -47 -60M-44 -36Q-19 -45 -22 -66Q-6 -52 -21 -39M-5 -67Q14 -59 13 -45M36 -65Q51 -52 48 -36M49 -60Q78 -53 72 -32M25 -44Q25 -54 15 -63',2.5)+
      pen('M-69 -39Q-63 -63 -41 -54M-52 -42Q-32 -41 -30 -69M-14 -74Q9 -81 24 -56M21 -70Q42 -80 57 -68M55 -54Q77 -48 74 -29',5,v)+
      rim('M-64 -60Q-57 -76 -25 -68M-13 -81Q19 -102 35 -76M68 -54Q88 -49 81 -40')+
      ticks(-52,-36,6)+ticks(36,-61,4);
    if(i===5) return p('M-68 8Q-91 -55 -43 -72Q25 -100 59 -56Q84 -31 68 9L52 -20Q46 -38 29 -47Q13 -24 -35 -14L-44 35L-55 7Z',c,4)+
      p('M-64 -7Q-14 -47 18 -61Q-26 -36 -66 -23Q-52 -47 -15 -65Q-64 -50 -64 -7',v)+pen('M-52 -11Q-12 -23 19 -54M40 -58Q67 -44 69 -21',2)+rim('M-75 -32Q-63 -74 4 -74');
    return p('M-62 40Q-69 21 -68 13Q-79 14 -77 -11Q-96 -29 -66 -51Q-79 -70 -37 -65Q-13 -92 9 -77Q39 -97 51 -68Q87 -69 70 -41Q91 -19 63 4Q68 -19 45 -34L33 -44Q37 -18 24 -6Q29 -28 12 -43Q-6 -23 -31 -23Q-35 -15 -46 -12L-49 13L-61 7Z',c,4)+
      p('M-72 9Q-81 -14 -57 -24L-67 -29Q-15 -43 2 -65Q-12 -32 -41 -29L-24 -28L-46 -8L-50 13ZM12 -43Q16 -55 9 -68Q36 -53 27 -13Q29 -31 12 -43M33 -44Q37 -58 49 -61Q40 -56 41 -43L59 -27Z',ink)+
      p('M-73 -21Q-61 -43 -28 -49L-42 -40L-8 -56L-38 -35L-37 -40ZM-57 -52Q-24 -65 -17 -71Q19 -88 27 -63Q11 -73 -10 -60L-4 -67ZM38 -62Q58 -75 68 -57Q55 -65 38 -55ZM50 -49Q77 -43 71 -22Z',v)+
      pen('M-59 -9Q-40 -17 -32 -30M-38 -15Q3 -21 10 -47M-28 -64Q-4 -86 17 -65M42 -52Q67 -54 67 -33',2.2)+
      rim('M-69 -44Q-48 -69 -21 -66M-9 -76Q12 -82 23 -69M45 -68Q62 -72 70 -62')+ticks(-60,-41,5);
  }
  function eye(expr,far){
    const round=expr==='shock'||expr==='worry', smile=expr==='laugh'||expr==='joy'||expr==='proud',
      frown=expr==='anger'||expr==='focus', ache=expr==='sad'||expr==='worry',
      a=far?-1:1, xx=round?1:5, pupil=round?3.2:5.8;
    const brow=ache?'M-23 -16Q-10 -12 14 -26Q11 -13 -23 -16':
      frown?'M-24 -23L15 -13L20 -17L18 -8Q-3 -9 -24 -23':
      expr==='smug'&&!far?'M-24 -22Q-11 -37 14 -19Q-4 -25 -24 -22':
      'M-21 -18Q-10 -27 15 -20L16 -16Q-5 -21 -21 -18';
    const lid=smile?pen('M-16 3Q-1 -15 14 4',5)+pen('M-21 5L-15 3M-17 9L-13 6',1.7):
      (round?e(0,0,17,16,white,2.5):
      p(frown?'M-19 -9L17 -1Q6 15 -16 4Z':ache?'M-18 0Q-8 2 15 -5Q10 11 -14 5Z':'M-18 -5L16 -5Q15 12 -12 6Z',white,2.1))+
      e(xx*a,frown?1:0,pupil,pupil+(round ? .4 : 1.1),ink)+
      (round?'':e(xx*a-2,-2,1.7,1.6,white))+
      (round?pen('M-15 17Q-10 20 3 20',1.2):pen(frown?'M-20 -10L15 -2':'M-19 -6L16 -6',3.5));
    return at(far?46:-11,far?-2:1,p(brow,ink,2)+lid,far?-.78:1,far?.89:1);
  }
  function mouth(x){
    if(x==='shock'||x==='anger') return p('M-24 7Q-20 -17 -2 -10L3 -12Q23 -13 21 11L19 18Q6 7 -19 15Z','#471829',3)+
      p('M-19 -1Q-17 -12 1 -9Q17 -11 17 -1Q12 -6 5 -3L1 -5L-4 -3Q-14 -6 -19 -1',white)+p('M-14 10Q-4 -2 15 11Q4 8 -14 10','#ed7274');
    if(x==='laugh'||x==='joy') return p('M-26 -9Q-11 -3 22 -10Q20 12 3 19Q-15 20 -26 -9','#532037',3)+
      p('M-23 -7Q-10 -2 20 -8L18 -2Q3 4 -19 0Z',white)+p('M-13 8Q0 1 12 10Q2 23 -13 8','#fa8381');
    if(x==='smug') return p('M-24 -5Q-7 -1 19 -8Q0 16 -24 -5',white,2.6)+pen('M-25 -8L-27 -2M14 2L18 -1',1.5);
    return pen(({calm:'M-13 -1Q-8 4 11 0',worry:'M-19 0L-14 -4L-5 -1L2 -5L9 -2L16 -6',sad:'M-15 2Q-3 -8 11 -1',focus:'M-14 1L12 -3',proud:'M-21 -3Q0 10 17 -6'})[x],3.2)+pen('M-4 6L4 6',1.3);
  }
  function head(i,x,kit,back){
    const skin=skins[i],hairColor=hairs[i],isAgent=i===3;
    const pony=i===5?p('M-55 -38Q-93 -79 -110 -24Q-121 50 -137 64Q-81 66 -83 24Q-72 51 -81 63Q-54 51 -61 4Z',hairColor,4)+
      pen('M-82 -43Q-103 -38 -104 4Q-105 42 -118 51',4,hairLight[i])+e(-67,-36,8,18,gold,3):'';
    const shape='M-58 0Q-71 -61 -13 -70Q56 -80 65 -15L66 9L70 21L60 46Q45 63 27 70Q3 73 -40 46Q-54 39 -58 0Z';
    if(back) return pony+p(shape,isAgent?skin:hairColor,4)+hair(i,kit,true)+wash('M-65 -10Q-38 57 60 7Q40 73 4 66L-49 39Z');
    const beard=isAgent||i===2?p('M-46 11Q-14 40 4 34L11 31L23 35Q47 28 58 30L68 11L61 49Q50 64 28 74L18 72L11 74L-29 58L-41 40Z',hairColor,2.5)+
      pen('M-33 39L-28 48M-18 48L-14 57M-7 51L-2 62M8 58L12 67M17 62L21 69M28 58L32 67M42 54L41 62M49 45L50 53',3.2,hairLight[i])+
      ticks(-22,45,6)+ticks(31,54,5)+p('M-10 41Q21 19 47 37L38 52L5 54Z',skin):'';
    const lens=isAgent||i===5?pen('M-51 1L-37 5M13 2Q21 -5 27 1',3)+
      e(-11,4,25,21,none,3)+e(47,2,20,20,none,3)+pen('M-35 4H-31M11 3H16M26 2H30M62 2L69 -1',3,gold)+
      rim('M-32 -3L-25 -11M-32 5L-19 -10M33 -4L40 -13',2):'';
    return pony+p(shape,skin,4)+
      wash('M-54 16L-55 -29L-32 -63L46 -45L64 -17L42 -30L19 -31L8 -25L-17 -11L-34 -8L-33 17L-7 49L27 69Q-16 62 -41 38Z',.25)+
      tint(p('M-47 2Q-34 43 -12 48L-39 43Z',hatch),.6)+
      rim('M57 -34L63 -7M67 22L59 42L43 55',2.4)+
      p('M-49 6C-68 -17 -85 2 -65 25Q-59 34 -45 29',skin,3.5)+
      pen('M-67 8Q-59 -2 -53 13L-60 13Q-54 23 -51 21',2)+
      beard+(i===4?at(0,-8,hair(i,kit,false)):hair(i,kit,false))+eye(x,false)+eye(x,true)+
      p('M25 -1L21 11L32 17L18 21L15 16Z','#a35039')+pen('M24 1L29 13L34 16L26 19',2.1)+
      rim('M25 13L28 15',2)+
      ticks(-24,17,7,9,'#8f4134')+ticks(40,16,5,8,'#8f4134')+
      (i===1?e(-8,14,1.5,1.5,'#863920')+e(-14,17,1.2,1.2,ink)+e(-4,19,1,1,ink)+e(43,16,1.4,1.4,ink)+e(54,13,1,1,ink):'')+
      at(20,39,mouth(x),1,1,-4)+lens+
      (i===5?e(-54,27,4,4,gold,2):'')+
      (x==='sad'?p('M-24 7Q-13 12 1 8L-15 14Q-22 36 -29 33Q-34 30 -24 7', '#9cdce7',1.5)+rim('M-25 14L-27 23'):'')+
      (x==='worry'?drop(-45,-17,.7):'')+
      (x==='anger'?pen('M15 -12L19 -5M25 -14L23 -8',2):'');
  }
  const drop=(x,y,s)=>at(x,y,p('M0 -17C-1 -8 -19 13 0 15C15 15 7 -7 0 -17Z','#68cae5',3)+rim('M-3 -3L-5 5'),s);

  function wardrobe(i,kit){
    const c=['#3d3646',kit,'#254860','#303753','#34505d','#eca23e'][i];
    const body='M-23 72L-80 92Q-106 119 -86 178L-85 230Q-38 251 82 231L79 159L89 103L30 72Z';
    const cloth=p(body,c,4)+wash('M-73 98L-40 182L-19 155L-33 193L23 181L-40 206L-26 219L-66 213L-21 235L-79 229L-81 180L-92 125Z')+
      tint(p('M-80 157L-50 205L-72 190L-44 220L-77 215ZM76 153L28 209L71 186L56 209L81 183Z',hatch),.6)+
      pen('M-75 149Q-56 175 -34 182M-60 211L-17 224M79 174L59 194',1.7)+rim('M-85 99L-42 84',3);
    let top='';
    if(i===0) top=p('M-45 71L39 69L46 109L22 201L-35 124Z','#17151e',3)+
      p('M-36 58L-81 67L-74 102L-53 106L-71 122L19 226L-29 99ZM36 68L61 87L58 103L69 114L23 193L42 103Z','#51475b',4)+
      pen('M-62 101L-40 97L-56 79M55 109L45 111M-46 119L-3 180M-7 82L-4 98M6 82L9 99M20 79L22 95M33 75L34 90',2.1)+
      p('M-38 56Q1 87 38 59L43 88Q13 109 -30 87Z','#292431',3)+
      pen('M-21 72L-18 89M-10 77L-6 93M3 80L6 96M16 79L18 94M28 73L30 87',2)+
      e(6,204,4,4,ink)+rim('M-74 71L-39 62M-60 121L-22 161');
    if(i===1) top=p('M-31 74L10 106L39 74L30 70L11 89L-20 69Z',white,2)+
      pen('M-70 96L-32 82M49 83L83 101',5,white)+p('M-45 121L-24 121L-27 137L-34 143L-43 136Z',white,2)+
      p('M-39 124L-30 124L-34 135Z',kit)+rim('M55 91L79 105');
    if(i===2||i===5) top=pen('M-29 72L2 101L36 76M2 101L6 232',5,white)+pen('M-35 78L-1 108L42 76M-32 92L-3 165L40 88',2.8)+
      (i===2?p('M-9 161L7 159L17 169L0 180L-12 174Z',gold,3)+pen('M-74 96L-42 85M51 85L79 99',6,white):
        r(-19,154,42,53,white,3,4)+r(-14,159,32,11,hot)+e(1,184,9,10,'#556679'));
    if(i===3) top=p('M-33 77L-20 67L10 90L29 68L44 87L14 172Z',white,3)+p('M0 87L18 84L23 95L15 102L29 151L12 179L-4 139L7 102Z','#a73645',3)+
      p('M-31 73L-60 101L-45 109L-58 123L22 197ZM32 70L59 95L49 108L60 119L12 190Z','#47506d',3)+pen('M-70 143L-42 151',4,hot);
    if(i===4) top=p('M-38 60Q-15 84 40 63L55 91Q41 116 -40 107L-55 95ZM-42 107L-14 111L-27 216L-65 206Z',kit,4)+
      pen('M-35 74L-42 100M-12 80L-16 103M12 79L14 101M33 76L40 97M-42 121L-19 126M-46 147L-24 153M-52 175L-26 182M-57 200L-32 206',11,white);
    return {c,cloth,top};
  }
  function hand(type,skin){
    if(type==='point') return p('M-6 -16L1 -24L16 -22L20 -16L55 -18Q66 -12 56 -7L27 -4Q34 1 27 5Q31 11 23 13Q24 20 16 21L4 20L-9 13Z',skin,3.5)+
      pen('M31 -5L14 -4M27 5L15 4M23 13L12 11M2 -14L12 -10L15 -13',1.9)+rim('M26 -13L52 -15');
    if(type==='open'||type==='wave') return p('M-6 -14Q4 -15 10 -29Q16 -35 20 -28L17 -16L43 -22Q53 -21 47 -14L29 -6L53 -11Q62 -7 53 -3L32 2L51 2Q59 6 50 10L30 11L43 16Q47 22 38 22L11 18L-8 12Z',skin,3.2)+
      pen('M9 -12Q21 -5 18 5M8 10L24 9',1.8)+rim('M24 -14L42 -19');
    return p('M-8 -14L6 -20L13 -19Q22 -26 27 -17Q37 -16 34 -8Q41 -3 35 3Q38 11 29 13Q26 22 12 19L-8 14Z',skin,3.2)+
      pen('M0 -9L12 -13L21 -9Q23 -3 11 -3M27 -16L25 -12M34 -8L24 -5M33 3L22 3M29 13L17 10',2)+rim('M13 -16L20 -18');
  }
  // The shoulder, elbow and wrist stay connected as the shirt and hand change.
  const arms={
    rest:[[-104,163,-97,222,80],[104,163,91,218,100]],
    point:[[-102,162,-82,225,72],[130,107,186,82,-17,'point']],
    shrug:[[-104,152,-138,117,-152,'open'],[110,150,147,110,-27,'open']],
    cross:[[-100,162,29,138,-6],[96,164,-36,130,-165]],
    cheer:[[-115,61,-116,-12,-88],[117,59,128,-16,-86]],
    think:[[-96,182,-14,138,-18],[74,167,12,91,-104]],
    wave:[[-117,93,-121,22,-99,'wave'],[102,160,91,228,100]],
    run:[[-132,143,-185,186,123],[96,136,128,84,-49]],
    gasp:[[-100,156,-71,66,-62,'open'],[104,156,86,62,-102,'open']],
    offer:[[-100,163,-71,212,71],[113,164,162,154,-20,'open']]
  };
  function arm(i,c,pose,j,held,kit){
    const [x,y,xw,yw,d,type]=arms[pose][j],a=j?1:-1,x0=72*a,y0=115,
      dx=x-x0,dy=y-y0,ux=xw-x,uy=yw-y,short=i===1,skin=skins[i];
    const upper='M'+x0+' '+y0+'L'+x+' '+y,lower='M'+x+' '+y+'L'+xw+' '+yw;
    const segment=(s,color,width)=>pen(s,width+7)+pen(s,width,color);
    const cuff=(x,y,A,B,k,w)=>at(x,y,pen('M0 -'+w+'V'+w,7,k),1,1,Math.atan2(B,A)*180/Math.PI);
    const elbow=short?'M'+x0+' '+y0+'l'+dx*.56+' '+dy*.56:upper;
    const grasp=j===1&&pose==='offer'&&held;
    const grip=grasp?({mic:[36,-48,24],flag:[46,-20,7],phone:[24,-31,-9],cup:[19,-39,1],bottle:[22,-12,6]})[held]:null;
    return segment(upper,short?skin:c,45)+
      (short?pen(elbow,46,c)+cuff(x0+dx*.66,y0+dy*.66,dx,dy,white,22):'')+
      segment(lower,short?skin:c,short?34:43)+
      tint(at(0,8,pen(lower,13,shade)),.3)+
      (short?'':cuff(xw-ux*.13,yw-uy*.13,ux,uy,i===3?white:ink,20))+
      (grip?at(xw+grip[0],yw+grip[1],prop(held,kit),.96,.96,grip[2]):'')+
      at(xw,yw,hand(grip?'grip':type,skin),1,1,d)+
      pen('M'+(x-8)+' '+(y+4)+'l15 -6m-11 10l16 -6',1.5)+
      ticks(x-6,y+8,5,6)+
      rim('M'+(x0-14)+' '+(y0-13)+'l'+dx*.48+' '+dy*.48,2.6);
  }
  function legs(i,kit,run){
    const jog=run?['M-34 231L-83 310L-173 313','M34 231L108 293L70 386']:['M-38 229L-45 313L-56 388','M38 229L44 311L54 388'];
    const boot=p('M-22 -3L16 -3L24 8Q54 9 52 25Q37 34 -25 26Z','#302c38',4)+
      pen('M14 3L8 9M24 9L20 15M-20 22L45 24',3,white);
    return jog.map((L,j)=>pen(L,53)+pen(L,45,i===1?skins[i]:'#393343')+
      (i===1?pen((run?['M-106 311L-171 313','M99 316L72 383']:['M-48 335L-56 385','M47 336L54 385'])[j],43,kit):'')+
      wash(j?'M13 244L35 296L33 242':'M-57 234L-62 270L-21 246')+
      (run?(j?at(70,386,boot):at(-173,313,boot,1,1,-99)):at(j?54:-56,388,boot))).join('')+
      p('M-71 216L69 216L82 270L20 279L0 255L-16 279L-84 270Z',i===1?white:'#373043',4)+
      pen('M-72 261L-24 268M70 260L24 268',4,i===1?kit:ink);
  }
  function figure(ch,kit,back,full,held){
    const i=ids.who.indexOf(ch.who),pose=ch.pose,x=ch.expr,{c,cloth,top}=wardrobe(i,kit);
    const lean=({run:14,gasp:-5,offer:5,think:4,point:6})[pose]||0;
    const tilt=({smug:-9,proud:-8,sad:8,laugh:-10,anger:6,worry:3,shock:-6})[x]||0;
    if(back) return p('M-172 219Q-143 89 -40 72L34 62Q116 79 129 209Z',c,4)+
      pen('M-88 98Q-48 56 51 79',10,i===1?white:ink)+wash('M-110 132Q-54 105 -14 114L120 188L129 208L-155 211Z')+
      at(0,0,head(i,x,kit,true),i===5?1:-1,1,-7);
    const near=arm(i,c,pose,0),far=arm(i,c,pose,1,held,kit),front=['cross','think','gasp'].includes(pose);
    return (full?legs(i,kit,pose==='run'):'')+
      g('rotate('+lean+' 0 158)',(front?'':far)+cloth+p('M-27 34L-30 80L11 94L32 71L28 34Z',skins[i],3)+
      wash('M-28 38L-27 71L20 82L27 68Z')+top+
      at(0,0,head(i,x,kit,false),1,1,tilt)+near+(front?far:''));
  }

  // Small foreground objects, in a nominal 120×120 frame, centred on the origin.
  function prop(k,kit){
    switch(k){
      case 'ball':return e(0,0,51,51,white,4)+
        p('M-17 -10L3 -24L23 -9L15 13L-8 15ZM-43 -28L-34 -32L-30 -15L-46 -1L-50 -5ZM-36 34L-31 16L-13 24L-9 42L-20 46ZM42 -25L34 -30L28 -15L45 0L50 -7ZM21 46L10 39L18 23L32 15L38 34ZM-16 -47L3 -38L20 -46Q2 -55 -16 -47Z')+
        pen('M-31 -15L-16 -9M4 -23L3 -40M22 -9L32 -18M15 12L21 24M-8 15L-16 25M-45 -3L-31 18M44 -2L32 17M-8 41L11 40M-34 -31L-17 -47M19 -47L35 -29',2.4)+
        wash('M-48 -14Q-30 47 42 22Q13 67 -31 38Q-56 25 -48 -14Z')+rim('M-28 -32Q-13 -46 2 -45',4);
      case 'flag':return pen('M-22 80V-99',11)+pen('M-22 80V-99',5,white)+
        p('M-19 -94Q0 -110 20 -99T68 -98L68 -44Q49 -29 21 -45T-19 -38Z',gold,4)+wash('M-18 -44L-1 -88L0 -48L36 -49L63 -79L65 -46L43 -39L10 -49Z');
      case 'cup':return p('M-33 -45Q-80 -49 -43 -7L0 17L44 -7Q79 -50 33 -45',brass,4)+
        p('M-34 -33Q-54 -35 -40 -18L-23 -7M34 -33Q54 -35 40 -18L23 -7',ink)+
        p('M-36 -59H36Q37 0 7 7L9 26L28 36H-28L-8 24L-6 7Q-34 2 -36 -59Z',brass,4)+
        r(-35,35,70,19,'#663833',3,3)+r(-20,39,40,10,gold,2,1)+rim('M-24 -48Q-23 -11 -11 -9',5)+glint(29,-48,.9);
      case 'clock':return e(0,0,54,54,'#813443',4)+e(0,0,46,46,white,3)+times(12,i=>at(0,0,pen('M0 -36L0 -41',3),1,1,i*30))+
        pen('M-19 -17L0 0L32 -10',6)+e(0,0,5,5,hot,2)+pen('M1 0L-11 34',2,hot);
      case 'whistle':return pen('M22 1Q53 -16 65 -39T67 -87',6)+e(29,0,10,10,gold,4)+
        p('M-57 -16L6 -25Q49 -21 30 19Q2 41 -17 8L-55 10Z',brass,4)+e(9,2,16,16,'#c37628',3)+r(-23,-19,14,10,ink)+glint(29,-19,.8);
      case 'contract':return r(-45,-56,95,128,'#652f2d',4,5)+r(-39,-50,81,114,white,3,2)+r(-19,-61,42,14,brass,2,3)+
        pen('M-24 -27H25M-25 -13H27M-25 -2H6M-25 10H22M-25 19H14M-25 44H-4',2,'#986958')+
        e(20,38,13,13,hot,2)+e(20,38,8,8,none,2,gold)+pen('M-28 33L-9 24L-20 38L2 26',2);
      case 'mic':return p('M-20 -8H20L12 73L-11 73Z','#495263',4)+e(0,-24,32,33,'#6b747e',4)+e(0,-24,30,31,hatch)+pen('M-29 -26H29',5)+r(-29,4,58,36,kit,4,4)+e(0,22,8,9,white,2);
      case 'board':return r(-78,-52,156,111,'#127061',5,5)+r(-67,-42,134,90,none,2,0,white)+
        e(0,2,16,16,none,2,white)+pen('M0 -42V47M-66 -23H-43V27H-66M67 -23H43V27H67',2,white)+
        pen('M-26 19Q-7 -32 29 -26L21 -31M28 -26L24 -19',3,white)+e(-27,17,8,8,hot,3)+e(20,-5,8,8,'#86beef',3)+e(40,20,8,8,hot,3);
      case 'boots':return times(2,j=>at(j?0:-7,j?13:-18,p('M-53 -24L-26 -14L-7 -24L25 0Q67 4 56 20L-49 23Z',j?kit:'#363247',4)+
        pen('M-48 16H53M-14 -1L-2 -12M-4 4L9 -6M8 7L17 2',4,white)+pen('M-40 22V27M20 22V27M39 22V26',7),1,1,j?-4:12));
      case 'gloves':return times(2,j=>at(j?19:-18,j?6:0,hand('open',white)+r(-20,-17,19,35,kit,3),1.6,1.6,j?-70:-115));
      case 'bottle':return r(-12,-66,24,22,'#e84d3c',3,4)+p('M-15 -50L-26 -22V50Q0 61 26 50V-22L13 -50Z','#8fdee5',4)+r(-24,-8,48,32,white,2)+rim('M-16 -22V36',4);
      case 'camera':return r(-62,-34,124,80,'#424451',5,8)+r(-28,-46,60,19,ink,2,3)+e(6,5,37,37,ink,3)+e(6,5,28,28,glass,3)+e(6,5,16,16,ink)+e(-1,-3,7,7,white)+r(-52,-25,19,11,white,2,2)+glint(-44,-20,1);
      case 'cone':return p('M-41 38L-9 -51H8L45 38Z','#ff682f',4)+r(-60,32,120,17,'#e24323',4,4)+p('M-17 -23H16L22 -7H-23ZM-28 8H30L36 23H-34Z',white);
      case 'ticket':return p('M-63 -35H63V-9Q46 0 63 9V35H-63V9Q-48 0 -63 -9Z',gold,4)+e(-21,0,20,20,kit,3)+times(7,i=>r(15+i*5,-19,i%2?1.5:3,38,ink))+pen('M2 -32V31',2);
      case 'scarf':return r(-85,-19,170,40,kit,4,3)+times(6,i=>r(-74+27*i,-16,12,34,white))+times(6,i=>pen('M-85 '+(i*6-15)+'l-14 4M85 '+(i*6-15)+'l14 4',4));
      case 'phone':return r(-33,-60,66,120,'#3a3741',4,10)+r(-26,-51,52,94,glass,2,3)+e(0,51,3,3,white)+rim('M-21 -19L6 -45M-21 -8L14 -42',3);
      default:return '';
    }
  }

  // Location plates. All pattern and gradient references are local to one SVG.
  const sky=(mode='sky')=>r(-100,-100,920,430,fill(mode))+
    (mode==='night'?'':e(568,98,110,110,fill('aura'))+e(568,98,45,45,white)+
      tint(times(5,i=>at(i*176-62,i%2*55+36,p('M-73 5Q-62 -16 -44 -11Q-35 -38 -8 -25Q17 -68 39 -16Q65 -22 76 5L112 12H-79Z',white),.7+(i%3)*.2)),.65));
  function houses(){
    return times(9,i=>at(-54+i*98,188+(i*19)%37,
      r(0,0,99,100,i%2?'#a95944':'#bd7b56',2)+tint(r(0,0,96,98,fill('brick')),.65)+
      p('M-6 0L10 -36H90L104 1Z','#3c4858',3)+p('M-4 -2L9 -33L12 -5L56 -30L28 -4Z','#627181')+
      r(16,-56,15,36,'#844337',2)+r(13,-57,22,6,'#a85c43',2)+r(17,-66,4,11,'#7c3e39',1)+r(25,-66,4,11,'#7c3e39',1)+
      times(3,j=>at(14+29*j,14,r(0,0,15,28,j%2?'#ffdf98':'#374356',2)+pen('M-2 1H16M-2 28H17M1 10H14M8 4V26',2,'#ebccab')))));
  }
  function lights(x,y,s=1){
    return at(x,y,pen('M-7 0L-12 262M7 0L12 262M-7 26L8 58L-9 89L11 120L-11 153L12 187L-12 219',4)+
      pen('M-5 0L-10 262M5 0L10 262',1.5,'#b8c8c9')+r(-47,-28,94,62,'#38414e',4,4)+
      tint(e(0,0,119,94,fill('aura')),.69)+times(18,i=>e(-36+i%6*14.5,-17+Math.floor(i/6)*18,6,7,white))+
      rim('M-73 0H77M0 -55V46',1.5),s);
  }
  function grass(){
    return r(-130,278,980,270,fill('grass'))+
      tint(p('M54 278H173L-2 503H-143ZM314 278H436L507 500H276ZM577 278H707L865 500H751Z','#225732'),.28)+
      pen('M-88 302H834M537 301L329 495M-34 445H755',5,white)+
      pen('M467 369Q633 380 563 464',4,white)+
      tint(p(times(122,i=>'M'+((i*151)%730)+' '+(286+(i*37)%180)+'l-2 -5l5 4l4 -6l-1 7Z'),ink),.35)+
      tint(r(0,278,720,202,dot),.2);
  }
  function terrace(kit){
    return p('M-80 175H800V270H-80Z',fill('crowd'),4)+
      p('M-80 170L830 155L830 172L-80 187Z',kit,3)+
      pen('M-80 178L838 164',2,white)+
      r(-90,246,930,33,fill('fence'),3)+r(-100,268,920,13,kit,3);
  }
  function goal(){
    return p('M396 169L669 135L698 291L412 300Z',fill('net'),3,white)+
      p('M667 135L613 160L640 274L698 290Z',fill('net'),4,white)+
      pen('M411 300L396 169L669 135L698 291',13)+pen('M411 300L396 169L669 135L698 291',9,white)+
      tint(p('M413 300L698 291L606 336L293 341Z',shade),.28);
  }
  function seat(kit){
    return p('M-40 49L-51 -37Q-49 -66 -25 -64L28 -67Q54 -69 54 -44L52 46L66 86L-32 88Z',kit,4)+
      p('M-37 37L-42 -32Q-45 -55 -17 -52L35 -54Q46 -44 41 -16L39 40Z',none,2)+
      wash('M40 -55L52 -42L50 46L60 74L-25 77L-39 47L34 38Z')+
      rim('M-43 -34Q-46 -56 -24 -57L21 -60M-26 51L41 48',3)+
      p('M-40 -8Q-35 15 -26 34L-37 30Z',hatch)+e(33,29,3,3,ink);
  }
  function seats(kit,n=8){return times(n,j=>at(105*j,0,seat(kit)));}
  function dugout(kit){
    return p('M-36 444L-55 112L323 121Q547 141 491 405Z','#395661',6)+
      p('M-49 127L337 135Q496 162 478 318L-20 306Z',glass,4)+
      tint(p('M21 133L89 134L-14 263ZM135 134L161 135L18 299L0 297ZM266 137L369 151L200 306L77 304Z',white),.23)+
      pen('M99 133Q243 190 194 367M238 128Q386 179 347 413',10)+pen('M99 133Q243 190 194 367M238 128Q386 179 347 413',6,kit)+
      at(3,325,seats(kit,5),.98)+
      pen('M-65 110L311 119Q544 134 503 422',26)+pen('M-65 110L311 119Q544 134 503 422',19,kit)+rim('M-65 102L311 111Q554 122 511 422',3);
  }
  function wall(){
    return r(-110,-90,960,660,fill('room'))+
      tint(times(18,i=>r(-85+i*52,-90,48,630,none,2,3)),.45)+
      r(-100,333,930,24,'#764537',4)+r(-100,358,930,130,fill('wood'));
  }
  function windowFrame(rain){
    return r(-14,-14,312,260,'#573f3c',5,2)+r(0,0,284,230,glass,5)+
      (rain?r(0,0,284,230,fill('rain')):tint(p('M4 154L107 2H184L7 224L2 222ZM49 228L212 2H238L83 229Z',white),.29))+
      pen('M95 1V229M190 1V228M1 94H283',9)+
      r(-24,235,331,17,'#995f3e',3,2)+rim('M-19 239H302',2);
  }
  function shelf(kit){
    return r(-8,-8,280,304,'#553238',4)+r(5,5,254,271,'#302430',4)+
      at(55,68,prop('cup',kit),.84)+at(181,74,r(-60,-45,118,86,brass,4)+r(-48,-33,93,61,fill('crowd'),3))+
      r(-6,117,275,14,'#89523e',4)+
      times(12,i=>at(7+i*20,249,r(0,-88+(i*7)%20,20,95,['#b96140','#683f44','#38505a'][i%3],2)+r(3,-60,14,15,white)+e(10,-22,4,4,ink),1,1,i===11?-6:0))+
      r(-6,249,275,15,'#ae764b',4);
  }
  function desk(){
    return p('M-10 361H732L810 460H-99Z',fill('wood'),4)+
      pen(times(8,i=>'M-82 '+(362+i*14)+'h960'),1.5,'#e29d5c')+
      at(89,338,r(-32,-35,64,81,'#ac5640',4,6)+e(0,-33,31,8,ink,3)+
        pen('M34 -17Q78 -19 62 9Q56 24 34 20',7)+rim('M-23 -22V32',4));
  }
  function location(bg,kit,props){
    switch(bg){
      case 'bench':return sky('night')+houses()+lights(598,89,.76)+terrace(kit)+grass()+dugout(kit);
      case 'goal':return sky('night')+lights(105,85)+lights(578,83,.67)+terrace(kit)+grass()+goal();
      case 'touchline':return sky('dusk')+houses()+lights(93,83,.8)+terrace(kit)+grass()+(props.includes('flag')?'':at(578,255,prop('flag',kit),.77));
      case 'training':return sky()+houses()+times(15,i=>at(i*53,237,e(0,0,49,28,'#467347',2)+e(12,-22,36,23,'#7b9a43')))+
        r(-52,250,835,33,fill('fence'))+grass()+at(92,320,prop('cone',kit),.52)+at(603,338,prop('cone',kit),.7)+
        at(245,299,prop('ball',kit),.4)+at(236,154,goal(),.42);
      case 'stadium':return sky('dusk')+houses()+lights(589,93,.93)+lights(132,88,.75)+terrace(kit)+grass()+
        at(-3,470,seats(kit),.94,.94,-2);
      case 'stands':
      case 'rain':return sky(bg==='rain'?'night':'sky')+houses()+lights(82,105,.62)+terrace(kit)+grass()+
        p('M-77 -44H866V104L-15 66Z','#373746',4)+pen('M-45 81L742 113M49 9V255M426 0V193M677 24V188',12)+
        pen(times(10,i=>'M'+i*78+' 42l40 38l36 -34'),4,'#957051')+
        at(-14,304,seats(kit,10),.79,.81,-7)+at(9,384,seats(kit),1,1,-7)+at(-3,506,seats(kit),1.24,1.24,-7)+
        (bg==='rain'?tint(r(-60,-90,915,665,'#274767'),.45)+tint(r(-42,-50,852,610,fill('rain')),.7):'');
      case 'locker':return wall()+times(6,i=>at(130*i-26,27,
        r(0,0,130,335,'#9f6649',5)+r(11,24,108,277,'#472f35',3)+r(23,38,85,26,'#775340',2)+
        pen('M66 66Q85 60 66 91L19 117H111L65 88',4,'#efcb9c')+
        p('M44 98L11 124L20 163L36 157L32 242H98L96 158L111 166L121 121L79 97L62 111Z',i%3?kit:white,4)+
        pen('M41 102L61 119L82 102M17 146L35 141M100 142L115 150',5,i%3?white:kit)+
        wash('M37 140L64 188L51 176L72 222L40 204L59 233L35 239Z'))) +
        r(-50,343,840,81,fill('wood'),4)+at(606,353,prop('boots',kit),.7);
      case 'press':return r(-130,-100,980,680,'#1d334b')+
        times(5,j=>times(7,i=>at(-55+i*126,9+j*72,
          r(0,0,119,65,[white,'#7cb0bd',kit,'#48475f'][(i+j*3)%4],2,5)+
          (i%2?p('M36 18H80L74 39L55 51L40 39Z','#243246')+pen('M49 26L56 34L70 24',4,gold):
            p('M30 45L55 16L68 31L78 21L96 44Z','#253349')))))+
        r(-50,374,850,90,'#57373a',4)+at(91,363,prop('mic',kit),.88,.88,27)+at(618,360,prop('mic',kit),.96,.96,-27);
      case 'office':return wall()+at(23,44,windowFrame(true))+at(427,54,shelf(kit))+
        r(324,203,12,156,brass,4)+p('M276 209Q286 147 330 154Q377 150 393 209Z',brass,4)+
        e(334,210,53,8,white,3)+tint(e(334,243,94,88,fill('aura')),.65)+desk();
      case 'tactics':return wall()+at(350,211,prop('board',kit),4.3,3.55,-2)+
        r(13,410,691,30,'#976045',4)+pen('M559 401H595',10,white)+pen('M614 401H639',11,hot);
      case 'tunnel':return sky()+terrace(kit)+grass()+
        p('M-113 -40H853L501 136H211Z','#363348',4)+
        p('M-53 -42L211 134V304L-69 510ZM810 -42L501 135V304L823 505Z','#8d5146',5)+
        p('M-36 109L206 189V221L-35 192ZM800 101L504 187V219L800 183Z',kit,4)+
        p('M210 304H502L830 509H-75Z','#4d4b59',4)+
        times(4,j=>at(354,18+j*34,r(-105,0,210,15,white,4,4),1-j*.19))+
        pen('M-13 406L209 287M729 406L506 287',7,gold);
      case 'street':return sky('dusk')+at(-190,-158,houses(),1.98)+
        r(-51,380,856,108,'#585268',3)+r(-50,373,850,13,'#d69b76',2)+
        at(596,289,r(-39,-108,79,186,kit,4,7)+r(-31,-85,62,148,glass,3)+
          pen('M-10 -85V61M10 -85V61M-32 -54H31M-32 -25H31M-32 5H31M-32 35H31',4,kit)+r(-32,-102,64,11,white));
      case 'cafe':return wall()+at(361,50,windowFrame(false))+
        times(9,i=>at(i*97-77,2,p('M0 0L-12 110Q32 148 85 110L97 0Z',i%2?white:kit,4)))+
        at(143,210,r(-109,-69,227,142,'#37534e',7)+at(0,0,prop('ball',kit),.85))+desk();
      case 'bus':return r(-130,-70,980,655,'#4f5569')+at(-31,14,windowFrame(false),1.23)+at(386,14,windowFrame(false),1.23)+
        pen('M-41 51H812M138 55V132M531 55V132',8,gold)+e(137,150,16,19,none,6,gold)+e(530,150,16,19,none,6,gold)+
        at(-42,380,seats('#30465d',5),2,2);
      case 'home':return wall()+at(385,24,shelf(kit))+
        r(14,59,352,223,'#191922',4,9)+r(26,73,328,192,glass)+r(26,192,328,73,'#779144')+r(26,148,328,44,fill('crowd'))+
        at(4,115,goal(),.48)+r(-22,306,755,190,kit,5,25)+r(155,297,410,126,'#a75a48',5,22)+
        at(560,336,prop('scarf',kit),1.4,1.4,22);
      default:return '';
    }
  }

  function burst(x,y,c){
    return times(88,i=>{
      const d=i*47%235+192,w=(i%7===2?15:3);
      return at(x,y,p('M'+d+' 0L590 '+(-w)+'V'+w+'Z',i%5===0?ink:c),1,1,(i*4.09+(i*13%7)*.25));
    });
  }
  const heart=p('M0 -9C-26 -45 -57 -9 0 27C57 -9 26 -45 0 -9Z','#f64961',3)+rim('M-17 -9L-12 -13');
  function effects(fx,x,y,side){
    const outer=side===1?1:-1;
    const focus=(s,dx,dy)=>at(x+dx*outer,y+dy,s,outer,1);
    switch(fx){
      case 'speed':return tint(times(28,i=>at(i%2?720:0,(i*59)%470,p('M0 -6L'+(64+(i*57)%154)+' 0L0 4Z',i%5?white:ink),i%2?-1:1,1,-10)),.85);
      case 'shock':return focus(p('M-35 -6L-57 -44L-22 -22L-17 -66L-1 -28L19 -55L13 -13',gold,4),-96,-55);
      case 'spark':return times(11,i=>glint(i%2?663-(i*73)%121:42+(i*113)%114,96+(i*37)%366,.6+(i*5)%13/10,i%2?white:gold));
      case 'sweat':return focus(at(-3,-22,drop(0,0,1.3),1,1,-25)+at(-18,12,drop(0,0,.8),1,1,-60),-87,-31);
      case 'gloom':return tint(times(29,i=>p('M'+(i*27-5)+' -8l6 '+(126+(i*19)%125)+'l8 -250Z',ink)),.49);
      case 'heart':return focus(at(-7,1,heart,.95,.95,-19)+at(41,-43,heart,.62,.62,18),-125,-37)+glint(x+112*outer,y-37,.85);
      case 'confetti':return times(58,i=>at(i*157%741-12,(i*67)%510-12,p('M-3 -9L4 -7L1 9L-7 6Z',[gold,hot,white,'#72c6c4'][i%4],1.3),.62+i%3*.27,.86,i*29));
      case 'wind':return rim('M-66 218Q91 149 179 185Q199 194 176 198M-40 246Q36 211 87 212M784 318Q677 302 602 348M766 345Q678 348 636 393',4)+
        times(12,i=>at(i%2?720-i*19:21+i*12,i*77%364+80,p('M-9 0Q0 -12 17 -2Q0 8 -9 0',i%2?gold:'#9dc65a',1.5),1,1,i*11));
      case 'light':return tint(e(647,44,330,330,fill('aura')),.73)+
        tint(p('M545 -44L-150 508H84L627 -30ZM681 -21L181 510H261L718 -7Z',white),.16)+glint(634,106,2);
      default:return '';
    }
  }
  function allowed(kind,key){return ids[kind].includes(key);}
  function valid(a){
    return a && allowed('bg',a.bg)&&allowed('cam',a.cam)&&allowed('fx',a.fx)&&
      Array.isArray(a.chars)&&a.chars.length>0&&a.chars.length<=2&&
      a.chars.every(ch=>ch&&['who','pose','expr','side'].every(key=>allowed(key,ch[key])))&&
      new Set(a.chars.map(ch=>ch.side)).size===a.chars.length&&
      Array.isArray(a.props)&&a.props.length<=2&&a.props.every(k=>allowed('props',k))&&
      new Set(a.props).size===a.props.length;
  }
  function render(panel,hexColor){
    if(!valid(panel)) throw new TypeError('Unknown toon4 plate');
    const kit=typeof hexColor==='string'&&/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(hexColor)?hexColor:'#df313d';
    const {cam,bg,chars,fx,props}=panel,wide=cam==='wide',close=cam==='close',over=cam==='over',pair=chars.length===2;
    const s=wide ? .605 : close ? 1.71 : over ? 1.2 : 1.09;
    const y=wide?185:close?267:over?231:223;
    const focusLeft=chars[0].side==='left',flip=focusLeft?1:-1;
    const inset=pair?(wide?202:close?169:over?209:171):(wide?279:close?258:over?231:246);
    const x=focusLeft?inset:720-inset;
    const stage=location(bg,kit,props);
    const landscape=close?at(-151,-81,stage,1.42):over?at(-60,-35,stage,1.17):stage;
    const holder=chars.findIndex((ch,j)=>ch.pose==='offer'&&(!j||!over)&&!close);
    const held=holder<0?null:props.find(k=>['mic','phone','cup','flag','bottle'].includes(k));
    let content=plates(kit)+(bg==='goal'&&!focusLeft?at(720,0,landscape,-1,1):landscape)+tint(r(0,0,720,460,dot),.13);
    if(fx==='shock')content+=burst(x,y,white);
    const behind=['speed','gloom','light','confetti','wind','spark'].includes(fx);
    if(behind) content+=effects(fx,x,y,flip);
    // Ground long shots on an aisle or a floor instead of drawing boots on seats.
    if(wide&&['stands','rain','bus','home','press','office','cafe','locker','tactics'].includes(bg)){
      const aisle=['stands','rain','bus'].includes(bg);
      content+=r(-10,371,760,95,aisle?'#575568':fill('wood'),4)+
        pen('M0 390H720M0 422H720M0 451H720M68 375L-17 460M258 375L206 460M461 375L527 460M649 375L740 460',2,'#362841')+
        rim('M0 375H720',3)+tint(r(0,375,720,92,hatch),.18);
      if(aisle)content+=pen('M0 449H720',5,gold);
    }
    function draw(ch,j){
      const back=over&&j===1;
      const xc=back?(focusLeft?681:39):j?720-x:x;
      const yc=back?245:y+(j?11:0);
      const scale=back?1.69:s*(j ? .967 : 1);
      const dir=ch.side==='left'?1:-1;
      return (wide?tint(e(xc,yc+244,102,12,shade),.44):'')+
        at(xc,yc,figure(ch,kit,back,wide,j===holder?held:null),dir*scale,scale);
    }
    if(pair&&!over) content+=draw(chars[1],1);
    content+=draw(chars[0],0);
    if(pair&&over) content+=draw(chars[1],1);
    const cx=pair?360:(focusLeft?552:168);
    props.forEach((k,i)=>{
      if(k===held)return;
      const isBall=k==='ball',tall=k==='flag'||k==='mic',propScale=wide?(isBall ? .6 : .8):(k==='board'?1.22:1.06);
      const scored=bg==='goal'&&isBall&&!pair;
      const xp=cx+(props.length===2?(i?65:-65)*flip:0)+(scored?43*flip:0);
      const yp=scored?(close?220:205):wide?(isBall?406:tall?373:388):(isBall?388:tall?357:k==='scarf'?415:k==='clock'?398:383)+(i?12:0);
      const turn=k==='board'||k==='phone'||k==='contract'?-10*flip:k==='mic'?22*flip:k==='flag'?5:k==='scarf'?11:0;
      if(scored)content+=at(xp,yp,
        p('M-145 84L-18 -11L-74 18L-6 -17L58 -52L-1 14L-80 70L-61 43Z',white)+
        pen('M-95 34L-20 -10M-84 67L-14 10M-130 94L-105 74',3),flip,1);
      else if(isBall||wide||['cone','boots','camera','cup','bottle'].includes(k))
        content+=tint(e(xp,yp+propScale*(k==='flag'?77:49),propScale*62,9,shade),.45);
      if(k==='clock')content+=at(xp,yp,p('M-15 -49V-61H15V-49ZM-25 -59V-70H25V-59',brass,3)+
        pen('M-46 -41L-34 -52M46 -41L34 -52',7),propScale);
      content+=at(xp,yp,prop(k,kit),propScale,propScale,turn);
    });
    if(bg==='rain')content+=tint(r(0,0,720,460,fill('rain')),.42);
    if(!behind)content+=effects(fx,x,y,flip);
    content+=tint(r(0,0,720,460,dot),.085);
    // The art vocabulary has no external resources and no text nodes. A unique
    // prefix prevents local paint servers colliding when two editions coexist.
    const xml='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="460" viewBox="0 0 720 460" preserveAspectRatio="xMidYMid meet" '+
      'stroke-linejoin="round" stroke-linecap="round" focusable="false">'+content.replace(/@/g,'yt4p'+(++serial)+'-')+'</svg>';
    const svg=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
    if(svg.localName!=='svg')throw new Error('Invalid toon4 plate');
    return document.importNode(svg,true);
  }
  Y.toon4Art=Object.freeze({render,ids,version:1});
})(window.YG=window.YG||{});
