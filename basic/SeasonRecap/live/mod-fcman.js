/* mod-fcman.js — chat-man-v1 (jacob 12-30 '선수이모티콘', picked '이모티콘만'): our own players as emoticons of the fan chat. One drawn figure; the hair, the colours, the
   beard and the shirt number make the man, a keeper wears gloves and another shirt. Eight poses of four frames, in the look of the fans' own sixteen (mod-fcemo.js).
   The emoticon's name says all there is to draw: p_<pose>_<number or x>_<hair>_<hair colour>_<skin>_<beard>_<keeper>, so a window that only shows the chat reads no squad.
   What a man looks like: the colours come from his picture once (stadium light can fool it), the hair style from his name; the user changes it in 채팅 설정 › 선수 모습.
   Per career: 'yagobi.fclook.<save>' = { u: { id: [hair, hair colour, skin, beard] } chosen, g: { id: [hair colour, skin] } read from the picture }. Digits: outlines of Black Han Sans (SIL OFL 1.1). */
(function () {
  var Y = window.YG; if (!Y || Y.fcMan) return;
  var A0 = (function () { var K = '#33161a', U = 0, W = function (i, a) { return [0, a, 0, -a][i]; }, DG = ["M3 -31Q3 -39 4 -45Q5 -51 8 -55Q11 -60 16 -62Q22 -64 30 -64Q39 -64 44 -62Q49 -60 52 -55Q55 -51 56 -45Q57 -39 57 -31Q57 -24 56 -18Q55 -11 52 -7Q49 -3 44 -1Q39 2 30 2Q22 2 16 -1Q11 -3 8 -7Q5 -12 4 -18Q3 -24 3 -31ZM24 -43V-15H28Q33 -15 34 -16Q36 -16 36 -20V-48H32Q27 -48 26 -47Q24 -46 24 -43Z","M57 -16H45V-62H30L7 -57V-41L24 -42V-16H7V0H57Z","M8 -45 5 -60Q18 -64 30 -64Q36 -64 41 -63Q45 -63 49 -61Q52 -59 54 -55Q56 -51 56 -44Q56 -39 55 -36Q53 -32 50 -30Q47 -27 41 -24Q36 -22 27 -19V-16H55V0H4V-12Q4 -15 4 -18Q4 -20 5 -22Q6 -24 8 -26Q9 -28 12 -30Q13 -31 15 -32Q17 -34 19 -35Q21 -36 24 -37Q26 -38 28 -39Q30 -40 31 -40Q33 -41 34 -42V-47Q32 -47 30 -47Q28 -48 26 -48Q17 -48 8 -45Z","M18 -38 35 -40V-47Q33 -47 31 -47Q29 -48 25 -48Q19 -48 8 -45L6 -60Q18 -64 30 -64Q34 -64 39 -64Q43 -63 47 -62Q50 -60 53 -57Q55 -54 55 -48Q55 -38 46 -34V-33Q56 -29 56 -18Q56 -11 54 -7Q51 -3 47 -1Q43 1 38 1Q32 2 27 2Q16 2 5 -1L8 -18Q17 -15 24 -15Q30 -15 35 -16V-22L18 -24Z","M52 0V-10H59V-27H52V-62H17L2 -22V-10H32V0ZM32 -48V-27H22L31 -48Z","M4 -1 7 -18Q17 -15 24 -15Q31 -15 35 -16V-21L28 -22Q22 -22 18 -23Q14 -24 11 -26Q9 -28 8 -30Q7 -33 7 -36Q7 -37 7 -44Q7 -50 8 -62H53L52 -45L28 -47V-42L34 -41Q40 -40 45 -38Q49 -37 52 -34Q55 -32 56 -29Q57 -25 57 -21Q57 -15 55 -10Q54 -6 51 -4Q49 -2 46 -1Q44 0 40 1Q37 1 34 1Q31 2 28 2Q16 2 4 -1Z","M56 -20Q56 -13 55 -9Q53 -5 49 -3Q46 0 41 1Q36 2 30 2Q22 2 17 0Q12 -2 9 -6Q6 -10 5 -16Q4 -23 4 -31Q4 -40 5 -46Q6 -52 10 -56Q14 -60 20 -62Q26 -64 35 -64Q37 -64 40 -64Q42 -64 45 -63Q48 -63 50 -62Q53 -62 54 -61L51 -46Q47 -47 43 -47Q40 -48 36 -48Q28 -48 25 -47V-42H30Q36 -42 41 -41Q46 -40 49 -37Q53 -35 55 -31Q56 -27 56 -20ZM35 -18V-26H31Q28 -26 26 -25Q25 -24 25 -22V-14H29Q32 -14 34 -14Q35 -15 35 -18Z","M55 -62H6L7 -45L31 -45L14 0H36L55 -50Z","M18 -62Q23 -64 30 -64Q35 -64 39 -63Q43 -62 47 -60Q50 -58 52 -55Q54 -51 54 -46Q54 -36 48 -32V-31Q52 -29 54 -25Q56 -21 56 -17Q56 2 30 2Q4 2 4 -17Q4 -21 6 -25Q8 -29 12 -31V-32Q6 -36 6 -46Q6 -52 9 -57Q13 -61 18 -62ZM35 -18V-20L28 -23Q27 -24 26 -24Q25 -24 25 -22V-14H29Q32 -14 34 -14Q35 -15 35 -18ZM25 -44V-42L32 -39Q32 -38 33 -38Q35 -38 35 -40V-48H31Q28 -48 26 -48Q25 -47 25 -44Z","M35 -16V-22L30 -22Q22 -22 17 -23Q12 -25 9 -27Q6 -30 5 -34Q3 -37 3 -42Q3 -49 5 -53Q7 -58 11 -60Q14 -62 19 -63Q24 -64 30 -64Q37 -64 42 -62Q48 -60 51 -56Q54 -52 55 -46Q56 -40 56 -31Q56 -23 55 -16Q54 -10 51 -6Q48 -2 43 0Q38 2 31 2Q17 2 5 -1L8 -18Q18 -15 24 -15Q30 -15 35 -16ZM25 -45V-38H29Q32 -38 34 -38Q35 -39 35 -42V-49H31Q28 -49 26 -48Q25 -47 25 -45Z"];
const L=(d,w=5,c=K,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const P=(d,f,w=4.5,c=K)=>`<path d="${d}" fill="${f}"${w?` stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`:''}/>`;
const O=(x,y,rx,ry=rx,f=K,w=0,t='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${w?` stroke="${K}" stroke-width="${w}"`:''} ${t}/>`;
const G=(t,s)=>`<g transform="${t}">${s}</g>`;
const hx=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16)),mix=(a,b,t)=>{a=hx(a);b=hx(b);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const lt=(c,t)=>mix(c,'#ffffff',t),dk=(c,t)=>mix(c,'#1a0a12',t);
const rg=(id,c,a=.35,b=.28)=>`<radialGradient id="${id}" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="${lt(c,a)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dk(c,b)}"/></radialGradient>`;
const HAIR={
 short:h=>P('M25 53C18 20 40 5 66 6C94 6 110 24 103 53C100 45 97 41 93 36C78 41 58 39 45 30C38 38 29 43 25 53Z',h)+L('M42 18Q52 11 64 12',4,'#fff','opacity=".35"'),
 crop:h=>P('M25 52C22 20 42 9 64 9S106 20 103 52C100 44 96 41 92 40L88 35C72 31 56 31 40 35L36 40C32 41 28 44 25 52Z',h)+L('M44 18Q52 14 62 14',4,'#fff','opacity=".25"'),
 quiff:h=>P('M25 51C20 30 28 20 36 19C38 6 58 0 74 6C92 2 108 16 103 51C100 42 98 38 95 34C82 38 72 34 62 28C54 35 42 35 34 34C30 39 27 44 25 51Z',h)+L('M44 16Q56 8 70 12M62 28Q74 24 82 16',4,'#fff','opacity=".3"'),
 curly:h=>[[29,42,10],[28,28,12],[40,15,13],[56,9,13],[74,9,13],[90,16,13],[100,29,12],[100,43,9]].map(a=>O(...a,a[2],h,4.5)).join('')+P('M30 42C34 28 46 29 52 27C60 32 70 32 77 27C86 28 95 30 98 42C96 20 82 12 64 12S34 20 30 42Z',h,0),
 fringe:h=>P('M24 56C16 22 38 5 64 6C92 5 112 22 104 56C100 52 98 46 97 40L88 46L80 36L68 45L58 35L46 45L38 37C34 44 28 50 24 56Z',h)+L('M40 18Q52 10 66 12',4,'#fff','opacity=".32"'),
 long:h=>P('M25 53C20 22 40 6 64 7S108 22 103 53C101 36 88 26 64 24C42 26 28 36 25 53Z',h)+L('M64 9V23',3,'#fff','opacity=".25"'),
 bald:()=>L('M42 22Q50 16 60 16',5,'#fff','opacity=".6"')};
const arm=(p,c,sk,w=0)=>{const [x,y,ex,ey,hx,hy]=p,mx=(x+ex*2)/3,my=(y+ey*2)/3;const d=`M${x} ${y}Q${ex} ${ey} ${hx} ${hy}`;
 return L(d,19,K)+L(d,10.5,sk)+L(`M${x} ${y}L${mx} ${my}`,21,K)+L(`M${x} ${y}L${mx} ${my}`,12.5,c)+(w?O(hx,hy,w,w,'#f6f7fb',4.5):O(hx,hy,8,8,sk,4.5)+'')};
const eyes={happy:L('M35 58Q43 47 52 58M76 58Q85 47 93 58',6),open:O(44,57,6,8)+O(84,57,6,8)+O(46,54,2.2,2.6,'#fff')+O(86,54,2.2,2.6,'#fff'),wink:L('M35 58Q43 49 52 58',6)+O(84,57,6,8)+O(86,54,2.2,2.6,'#fff'),
 fierce:L('M33 46L52 52M95 46L76 52',6)+O(44,60,5.5,6.5)+O(84,60,5.5,6.5)+O(46,58,2,2.2,'#fff')+O(86,58,2,2.2,'#fff'),shut:L('M36 54L50 60L36 65M92 54L78 60L92 65',5.5),sad:L('M34 50L50 45M94 50L78 45',5)+O(44,60,6.5,8)+O(84,60,6.5,8)+O(46,57,2.6,3,'#fff')+O(86,57,2.6,3,'#fff')};
const mouth={big:'M47 69Q64 63 81 69Q80 87 64 87Q48 87 47 69Z',grin:P('M49 71Q64 76 79 71Q76 82 64 82T49 71Z','#fff',4),smile:L('M53 72Q64 80 75 72',5),o:O(64,75,5.5,6.5,'#7d1a2c',4),wave:L('M52 76Q58 70 64 76T76 76',5)};
const mth=k=>k=='big'?P(mouth.big,'#7d1a2c')+P('M54 82Q64 75 74 82Q64 88 54 82Z','#ff8a99',0):mouth[k];
function fig(p,o){const id='z'+(++U),c=p.gk?p.gkc||'#35b36b':p.c,sk=p.skin,F=`url(#${id}s)`,H=`url(#${id}h)`,C=`url(#${id}c)`,e=o.eye;
 const num=(y,s)=>{const D=String(p.n==null?'':p.n).replace(/\D/g,'').slice(-2).split(''),z=s/100,w=D.length*56*z;return D.map((d,k)=>`<path transform="translate(${64-w/2+k*56*z-1.5*z} ${y}) scale(${z})" d="${DG[+d]}" fill="#fff" stroke="${dk(c,.6)}" stroke-width="${6/z}" stroke-linejoin="round" paint-order="stroke"/>`).join('')};
 const body=P('M42 84C34 88 32 98 31 126H97C96 98 94 88 86 84Z',C)+(o.back?'':P('M52 83Q64 96 76 83','none',4,dk(c,.45)))+num(o.back?121:121,o.back?33:29);
 const backHair=p.h=='long'?P('M24 48C14 74 20 92 32 96L98 96C108 90 114 74 104 48Z',H):'';
 const beard=p.b?P('M30 62C33 80 46 88 64 88S95 80 98 62C93 72 85 72 77 68Q64 63 51 68C43 72 35 72 30 62Z',mix(p.hair,sk,.18),0):'';
 const ear=O(25,56,8,10,F,4.5)+O(103,56,8,10,F,4.5);
 const head=o.back?ear+P('M27 48C27 22 44 12 64 12S101 22 101 48C101 72 86 88 64 88S27 72 27 48Z',p.h=='bald'?F:H)+(p.h=='bald'?'':L('M44 74q3 5 7 6M78 80q6-2 8-7',4,dk(p.hair,.35)))
  :backHair+ear+P('M27 48C27 22 44 12 64 12S101 22 101 48C101 74 86 90 64 90S27 74 27 48Z',F)+beard+O(36,69,6,4,'#ff7a6b',0,'opacity=".45"')+O(92,69,6,4,'#ff7a6b',0,'opacity=".45"')+eyes[e]+mth(o.m)+HAIR[p.h](H);
 const A=(o.arms||[]).map(a=>arm(a,c,p.gk?'#f6f7fb':sk,p.gk?11:0)).join(''),A2=(o.front||[]).map(a=>arm(a,c,p.gk?'#f6f7fb':sk,p.gk?11:0)).join('');
 return {def:rg(id+'s',sk,.35,.22)+rg(id+'h',p.hair,.22,.4)+rg(id+'c',c,.22,.3),s:G(`translate(0 ${o.y||0}) rotate(${o.r||0} 64 110)`,A+body+G(`rotate(${o.hr||0} 64 86)`,head)+A2)+(o.x||'')};}
const heart=(x,y,s,f='#ff4d6d')=>G(`translate(${x} ${y}) scale(${s})`,P('M0 18C-24 3-26-15-14-18C-6-20-1-15 0-10C1-15 6-20 14-18C26-15 24 3 0 18Z',f,5)+L('M-14-10q3-4 7-3',4,'#fff'));
const ball=(x,y,r,a=0)=>G(`translate(${x} ${y}) rotate(${a}) scale(${r/14})`,`<circle r="14" fill="#fff" stroke="${K}" stroke-width="4"/><path d="M0-6L6-1.5 3.5 5H-3.5L-6-1.5Z" fill="${K}"/><path d="M0-6v-7M6-1.5l6.5-2.5M3.5 5l4 6M-3.5 5l-4 6M-6-1.5l-6.5-2.5" stroke="${K}" stroke-width="2.5"/>`);
const E={
 goal:['골이다!',i=>({eye:'happy',m:'big',y:[0,-5,0,-5][i],r:W(i,4),arms:[[40,94,14,84,8,46-i%2*4],[88,94,114,84,120,46-i%2*4]],x:L('M4 26L-2 16M124 26L130 16M18 12L15 2M110 12L113 2',5,'#ffd21f')})],
 shh:['쉿',i=>({eye:'wink',m:'o',hr:W(i,3),arms:[[40,94,24,108,28,122]],front:[[88,96,112,104,72,88+i%2*2]],x:''})],
 heart:['고마워요',i=>({eye:'happy',m:'smile',hr:W(i,4),arms:[],front:[[40,96,16,112,50,112],[88,96,112,112,78,112]],x:heart(64,107,[.75,.86,.77,.86][i])+heart(114,[26,20,14,10][i],[.3,.38,.42,.34][i])})],
 back:['내 이름이야',i=>({back:1,y:0,hr:W(i,3),front:[],arms:[[40,96,8,96,20,74-i%2*4],[88,96,120,96,108,74-i%2*4]],x:''})],
 king:['오늘의 주인공',i=>({eye:'happy',m:'grin',hr:W(i,4),arms:[[40,94,22,106,30,122],[88,94,106,106,98,122]],x:G(`rotate(${W(i,4)} 64 86) translate(0 ${[4,3,2,3][i]})`,P('M38 14L34-12L50 0L64-16L78 0L94-12L90 14Q64 8 38 14Z','#ffc933')+O(64,3,4,4,'#ff4d6d',2.5))+L(`M112 ${20-i*2}v10M107 ${25-i*2}h10`,4,'#ffe27a')})],
 miss:['아, 아깝다',i=>({eye:'sad',m:'wave',hr:W(i,3),y:[0,2,3,2][i],front:[[40,96,8,70,34,28],[88,96,120,70,94,28]],x:''})],
 save:['막았다',i=>({eye:'fierce',m:'big',r:W(i,3),arms:[[40,94,10,96,10,66]],front:[[86,98,122,92,112,62]],x:ball(112,42+i%2*3,17,i*20)+L('M126 24l6-7M110 20l1-9M94 26l-5-7',5,'#ffd21f')})],
 bye:['잘 가요',i=>({eye:'sad',m:'smile',hr:-4,arms:[[40,94,22,106,30,122],[88,94,118,88,[116,108,116,122][i],52]],x:L(`M${132-i%2*3} 38q4 8 0 16`,4,'#d5dcea')+G(`translate(41 ${68+i*5}) scale(.6)`,P('M0-10Q8 0 6 6Q3 11 0 11T-6 6Q-8 0 0-10Z','#6cc4ff',4,'#2a77b5'))})]};

    return { E: E, fig: fig, box: function (s, n, e) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + 152 * n + ' 152"><defs><filter id="eO" x="-12%" y="-12%" width="124%" height="124%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.6"/><feComponentTransfer><feFuncR type="linear" slope="0" intercept="1"/><feFuncG type="linear" slope="0" intercept="1"/><feFuncB type="linear" slope="0" intercept="1"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter><clipPath id="cl"><path d="M-20-30H150V126H-20Z"/></clipPath>' + e + '</defs>' + s + '</svg>'; } };
  })();
  var HS = ['short', 'crop', 'quiff', 'fringe', 'curly', 'long', 'bald'], HN = ['짧은 머리', '아주 짧은 머리', '넘긴 머리', '앞머리', '곱슬머리', '긴 머리', '민머리'], HC = ['#1d181b', '#46301f', '#7a4f2e', '#a27d50', '#d8ad5a', '#b0532a', '#a9a7ab'], CN = ['검정', '짙은 갈색', '갈색', '옅은 갈색', '금발', '붉은색', '회색'], SK = ['#f9d6b6', '#f1bf96', '#d9a077', '#b57a50', '#875336', '#66402b'], SN = [1, 2, 3, 4, 5, 6].map(function (i) { return '피부 색 ' + i; });
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function near(L, c, f) { var b = 0, m = 1e9; L.forEach(function (x, i) { var q = hex(x), d = 2 * Math.pow(q[0] - c[0], 2) + 4 * Math.pow(q[1] - c[1], 2) + 3 * Math.pow(q[2] - c[2], 2); if (d < m) { m = d; b = i; } }); return b; }
  function rows(k, c, one) {
    var q = String(k).split('_'), P = q[1], n = one ? 1 : 4, o = '', D = ''; if (q[0] !== 'p' || q.length !== 8 || !A0.E[P] || HS.indexOf(q[3]) < 0 || !HC[q[4]] || !SK[q[5]]) return '';
    var g = hex(c), green = g[1] > g[0] * 1.15 && g[1] > g[2] * 1.15, man = { n: q[2] === 'x' ? '' : q[2], h: q[3], hair: HC[q[4]], skin: SK[q[5]], b: q[6] === '1', gk: q[7] === '1', gkc: green ? '#f2b71f' : '#35b36b', c: c };
    for (var i = 0; i < n; i++) { var f = A0.fig(man, A0.E[P][1](i)); D += f.def; o += '<svg x="' + i * 152 + '" width="152" height="152" viewBox="-12 -20 152 152"><g filter="url(#eO)"><g clip-path="url(#cl)">' + f.s + '</g></g></svg>'; } return A0.box(o, n, D); }
  function col() { var q = /^#?([0-9a-f]{6})$/i.exec(String(((Y.state || {}).data || {}).color || '')); return q ? '#' + q[1] : '#7d27c4'; }

  // ---- what he looks like ----
  var ST = null, NO = {}, ASK = {};
  function data() { return (Y.state && Y.state.data) || {}; }
  function skey() { var d = data(); return 'yagobi.fclook.' + (d.career || d.club || ''); }
  function store() { var o = null; try { o = JSON.parse(localStorage.getItem(skey()) || 'null'); } catch (e) { } if (!o || typeof o !== 'object') o = {}; if (!o.u) o.u = {}; if (!o.g) o.g = {}; return o; }
  function put(o) { try { localStorage.setItem(skey(), JSON.stringify(o)); } catch (e) { } }
  // the picture, 40 px wide: the skin = the bright end of the skin-like dots in the middle (shadow makes everyone darker), the hair = the dots at the top of the head above it; grey is never guessed
  function read(img) {
    var N = 40, cv = document.createElement('canvas'); cv.width = cv.height = N; var x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N); var p = x.getImageData(0, 0, N, N).data, S = [], cx = 0, i, j, q;
    function at(a, b) { var o = (b * N + a) * 4; return p[o + 3] > 128 ? [p[o], p[o + 1], p[o + 2]] : null; }
    function skin(c) { var M = Math.max(c[0], c[1], c[2]), m = Math.min(c[0], c[1], c[2]); return c[0] > c[1] && c[1] >= c[2] && M > 55 && (M - m) / M > 0.16 && (M - m) / M < 0.68 && c[0] - c[1] > (M - m) * 0.25; }
    for (j = 12; j < 29; j++) for (i = 8; i < 32; i++) { q = at(i, j); if (q && skin(q)) S.push([q, i]); }
    if (S.length < 40) return null; S.sort(function (a, b) { return a[0][0] + a[0][1] - b[0][0] - b[0][1]; }); S.forEach(function (a) { cx += a[1]; }); cx = Math.round(cx / S.length); var sk = S[Math.floor(S.length * 0.9)][0], H = [];
    for (i = cx - 5; i <= cx + 5; i++) { var n = 0; for (j = 0; j < 14 && n < 3; j++) { q = at(i, j); if (!q) continue; if (n || j < 13) { if (j) H.push(q); n++; } } }
    if (H.length < 12) return null; H.sort(function (a, b) { return a[0] + a[1] + a[2] - b[0] - b[1] - b[2]; }); return [near(HC.slice(0, 6), H[H.length >> 1]), near(SK, sk)]; }
  function guess(id) { if (ASK[id]) return; ASK[id] = 1; var im = new Image(); im.onload = function () { var r = null; try { r = read(im); } catch (e) { } if (!r) { NO[id] = 1; return; } var o = store(); o.g[id] = r; var k = Object.keys(o.g); if (k.length > 160) delete o.g[k[0]]; put(o); }; im.onerror = function () { NO[id] = 1; }; im.src = '/img/face/' + id; }
  function hash(s) { var h = 5; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h; }
  // [hair, hair colour, skin, beard]; null = his picture is still being read
  function look(p, o) { o = o || store(); var id = p.id, u = id != null && o.u[id]; if (u && HS.indexOf(u[0]) >= 0) return u; var h = HS[hash(p.name) % 4], g = id != null && o.g[id]; if (g) return [h, g[0], g[1], 0]; if (id != null && !NO[id]) { guess(id); return null; } return [h, 1, 1, 0]; }
  function clean(n) { return String(n || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function isGk(p) { return /GK|골키퍼/i.test(String(p.pos || p.position || '')); }
  function who(name) { var n = clean(name), f = function (p) { return p && clean(p.name) === n; }; return (data().squad || []).filter(f)[0] || null; }
  function code(p, L, pose) { var n = +p.number; return ['p', pose, n > 0 && n < 100 ? n : 'x', L[0], L[1], L[2], L[3] ? 1 : 0, isGk(p) ? 1 : 0].join('_'); }
  // the emoticon of a man for this pose; '' = not known yet. gone = he left us (no number)
  function key(name, pose, gone, m) { if (!name || !A0.E[pose]) return ''; var p = who(name); if (!p && !gone && !m) return ''; p = { id: p && p.id != null ? p.id : null, name: name, number: gone ? null : (p && p.number) || (m && m.number), pos: (p && (p.pos || p.position)) || (m && m.pos) }; var L = look(p); return L ? code(p, L, pose) : ''; }
  // the men of today, one picture a call, long before they are needed
  function warm(men) { var o = store(); for (var i = 0; i < (men || []).length; i++) { var p = who(men[i] && men[i].name); if (p && p.id != null && !ASK[p.id] && !o.u[p.id] && !o.g[p.id]) { guess(p.id); return true; } } return false; }

  // ---- 선수 모습 (채팅 설정) ----
  var W = null, SEL = null;
  function uri(k) { return 'data:image/svg+xml,' + encodeURIComponent(rows(k, col(), 1)); }
  function esc(s) { return Y.esc ? Y.esc(s) : String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function men() { return (data().squad || []).filter(function (p) { return p && p.name && p.id != null; }).slice(0, 60); }
  function css() { if (document.getElementById('fcman-css')) return; var s = document.createElement('style'); s.id = 'fcman-css';
    s.textContent = '.fm-box{width:min(880px,94vw);max-height:88vh;display:flex;flex-direction:column;overflow:hidden}.fm-box h2{margin:0 0 4px;font-size:22px}.fm-box>p{margin:0 0 14px;color:var(--muted);font-size:14px;line-height:1.5}.fm-c{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;min-height:0;flex:1}'
      + '.fm-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;overflow:auto;align-content:start;padding:2px}.fm-l button{background:var(--soft,rgba(127,127,127,.12));border:2px solid transparent;border-radius:10px;padding:6px 4px 8px;color:inherit;font:600 13px/1.3 inherit;cursor:pointer;min-width:0}.fm-l button.on{border-color:var(--acc,#7d27c4)}.fm-l img{width:64px;height:64px;display:block;margin:0 auto 4px}.fm-l span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.fm-r{overflow:auto;padding:2px 4px 6px}.fm-pv{display:flex;justify-content:center;gap:6px;background:var(--soft,rgba(127,127,127,.12));border-radius:12px;padding:10px}.fm-pv img{width:96px;height:96px}.fm-r h3{margin:12px 0 0;font-size:17px}.fm-r h4{margin:12px 0 6px;font-size:13px;color:var(--muted)}.fm-o{display:flex;flex-wrap:wrap;gap:6px}.fm-o button{border:1px solid var(--line,#555);background:none;color:inherit;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer}.fm-o button.on{outline:2px solid var(--acc,#7d27c4);outline-offset:1px;font-weight:700}.fm-o .sw{width:36px;height:32px;padding:0}.fm-r .fm-z{margin-top:14px}@media(max-width:760px){.fm-c{grid-template-columns:1fr;overflow:auto}.fm-l{max-height:230px}}'; document.head.appendChild(s); }
  function lk(p, o) { return look(p, o) || [HS[hash(p.name) % 4], 1, 1, 0]; }
  function draw() {
    if (!W) return; var o = store(), L = men(), p = L.filter(function (x) { return String(x.id) === SEL; })[0] || L[0]; if (!p) { W.querySelector('.fm-c').innerHTML = '<p>선수단을 읽으면 여기에 나와요.</p>'; return; } SEL = String(p.id); var v = lk(p, o), gk = isGk(p), l = W.querySelector('.fm-l'), top = l ? l.scrollTop : 0;
    function ln(n) { var a = String(n).trim().split(/\s+/); return a[a.length - 1]; }
    function opt(k, V, N, sw) { return '<div class="fm-o">' + V.map(function (x, i) { var val = sw || k === 3 ? i : x; return '<button type="button" data-fm="' + k + '" data-v="' + val + '"' + (sw ? ' style="background:' + x + '"' : '') + ' class="' + (sw ? 'sw ' : '') + (String(v[k]) === String(val) ? 'on' : '') + '" title="' + N[i] + '" aria-label="' + N[i] + '" aria-pressed="' + (String(v[k]) === String(val)) + '">' + (sw ? '' : N[i]) + '</button>'; }).join('') + '</div>'; }
    W.querySelector('.fm-c').innerHTML = '<div class="fm-l">' + L.map(function (x) { return '<button type="button" data-fmp="' + esc(x.id) + '" class="' + (x === p ? 'on' : '') + '" title="' + esc(x.name) + '"><img alt="" src="' + uri(code(x, lk(x, o), 'shh')) + '"><span>' + esc(ln(x.name)) + '</span></button>'; }).join('') + '</div><div class="fm-r"><div class="fm-pv">' + (gk ? ['save', 'king', 'bye'] : ['goal', 'king', 'miss']).map(function (k) { return '<img alt="" src="' + uri(code(p, v, k)) + '">'; }).join('') + '</div><h3>' + esc(p.name) + '</h3><h4>머리 모양</h4>' + opt(0, HS, HN) + '<h4>머리 색</h4>' + opt(1, HC, CN, 1) + '<h4>피부 색</h4>' + opt(2, SK, SN, 1) + '<h4>수염</h4>' + opt(3, [0, 1], ['없음', '있음']) + (o.u[p.id] ? '<button type="button" class="ghost fm-z" data-fmz="1">처음 모습으로</button>' : '') + '</div>'; l = W.querySelector('.fm-l'); if (l) l.scrollTop = top; }
  function close() { if (!W) return; W.remove(); W = null; document.removeEventListener('keydown', esck, true); }
  function esck(e) { if (e.key === 'Escape' && W) { e.preventDefault(); e.stopPropagation(); close(); } }
  function open() {
    close(); css(); W = document.createElement('div'); W.className = 'tw-ov fm-ov'; W.innerHTML = '<div class="tw-box fm-box" role="dialog" aria-modal="true" aria-label="선수 모습"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>선수 모습</h2><p>채팅에 나오는 우리 선수 그림이에요. 머리 색과 피부 색은 선수 사진에서 골랐는데, 다르면 여기서 바꿔 주세요.</p><div class="fm-c"></div></div>'; document.body.appendChild(W);
    W.addEventListener('click', function (e) { if (e.target === W || e.target.closest('.tw-x')) return close(); var b = e.target.closest('[data-fmp]'); if (b) { SEL = b.getAttribute('data-fmp'); return draw(); }
      b = e.target.closest('[data-fm],[data-fmz]'); if (!b) return; var o = store(), p = men().filter(function (x) { return String(x.id) === SEL; })[0]; if (!p) return; if (b.hasAttribute('data-fmz')) delete o.u[SEL]; else { var v = lk(p, o).slice(), k = +b.getAttribute('data-fm'), x = b.getAttribute('data-v'); v[k] = k ? +x : x; o.u[SEL] = v; } put(o); draw(); });
    document.addEventListener('keydown', esck, true); draw(); var n = 0, t = setInterval(function () { if (!W || !warm(men()) || ++n > 60) { clearInterval(t); setTimeout(draw, 400); } else if (n % 6 === 0) draw(); }, 60); }
  Y.fcMan = { svg: function (k, c) { return rows(k, c || col()); }, key: key, warm: warm, open: open, close: close, poses: Object.keys(A0.E), _look: look, _read: read, _HS: HS, _HC: HC, _SK: SK };
})();
