// node dev/boardart/looks/looks.js <PretendardVariable.woff2> [goal scenes sheet.jpg, or - for none] [only,these,ids]
// The pictures of the in-FM settings window (ReportPanel.OvSettings.cs): every overlay theme as the game's own painters draw it (P.cs), and
// the goal scenes cut from the approved sheet. Names and figures are examples. -> basic/SeasonRecap/infm/ovlook-<id>.jpg, ovscene-<id>.jpg
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../../..'), infm = path.join(root, 'basic/SeasonRecap/infm'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'looks-'));
const font = fs.readFileSync(process.argv[2]).toString('base64');
// flat colours of the records box: ground, title band, text, dim, accent, rim, title letters, corner (InFmLook)
const C = { muk: ['101725', '1a2436', 'f4f6f9', 'a9b4c4', 'ff4a86', '26334a', 'f4f6f9', 9], bcast: ['0a0a0c', '111114', 'f4f5f7', 'c9ccd3', 'f2b134', '24242a', 'f4f5f7', 0], sprint: ['101419', '171f27', 'f6f9fa', 'c0cbd4', 'deff48', '34404b', 'f6f9fa', 2],
  folio: ['f8fbff', 'eff4fb', '111e33', '354963', '143f87', 'bdcddf', '111e33', 4], orbit: ['1b162c', '271f3e', 'faf8ff', 'd8d0e7', '66f0cd', '493a67', 'faf8ff', 14], manga: ['ffffff', 'd81a28', '111111', '3a3a3a', 'd01525', '111111', 'fff8ee', 0],
  arcade: ['0e0d40', '1f1e86', 'ffffff', 'cac8ff', 'ffe24a', 'ffffff', 'ffe24a', 0], depart: ['1a1d21', 'ffc61a', 'ffffff', 'ccd1d8', 'ffc61a', '33383f', '15171a', 5], najeon: ['1b0e0d', '3a1613', 'f8efdc', 'dcc9a3', '8fe8d4', '5f4726', 'fff8ee', 3],
  jersey: ['fbf4e6', '1d4fa8', '2a1a16', '59463a', '1d4fa8', 'd9c79f', 'fff6e4', 6], alley: ['17111f', '1d1526', 'f6f0ff', 'cfc3df', 'ff7fbc', '4b3d5c', 'ffe3f0', 8], snack: ['fbfaf4', 'c3170f', '1b1b1b', '4c4a43', 'b8140c', 'c4c0b4', 'fff8ee', 4],
  bill: ['f4f1e8', 'f4f1e8', '161616', '4a473f', '161616', 'a8a294', '161616', 0], groovy: ['fff1cf', '4a1d0c', '4a1d0c', '6e3d26', 'a3350c', 'dfc48a', 'ffe2a0', 10],
  crst: ['1d4fa8', '1d4fa8', 'ffffff', 'dce4f1', 'ffe08a', '1d4fa8', 'ffffff', 4], hanji: ['efe6d2', 'efe6d2', '17130f', '554b3e', 'a3201a', '17130f', '17130f', 2],
  dlab: ['1c0e2f', '1c0e2f', 'ffffff', 'd6c8ea', 'ff6fa8', '3d2460', 'ffffff', 0], metro: ['ffffff', '1f4fd8', '14161a', '4b515a', '1f4fd8', '1f4fd8', 'ffffff', 4],
  isle: ['37003c', '2a002e', 'ffffff', 'dcc8df', '00ff85', '57215e', 'ffffff', 8], nova: ['0b1354', '070c33', 'ffffff', 'c3ccf5', '9fd8ff', '2a357c', 'ffffff', 0], tifo: ['15171d', '15171d', 'f6f4ee', 'c9ccd4', 'f2c230', '1d4fa8', 'f4f2ec', 6], tick: ['f6f0e4', 'f6f0e4', '1a1917', '5b554c', '1d4fa8', '1d4fa8', '1a1917', 4], knit: ['fbf6ec', '1d4fa8', '2a1a17', '5c4d46', '1d4fa8', '1d4fa8', 'ffffff', 6] };
// the sets of a competition (LOOK_IDS=seri,liga … with LOOK_OUT, to look at them; they are not in the settings window)
for (const m of fs.readFileSync(path.join(root, 'basic/SeasonRecap/src/SeasonReview/CompArt.cs'), 'utf8').matchAll(/Id = "(\w+)"[\s\S]*?Rule = /g)) { if (C[m[1]]) continue; const v = n => (m[0].match(new RegExp('\\b' + n + ' = (?:0x)?(\\w+)')) || [])[1]; C[m[1]] = [v('Bg'), v('Head'), v('Ink'), v('Soft'), v('Hot'), /Light = false/.test(m[0]) ? v('Fill') : v('Low'), v('Tag'), +v('Round').replace('f', '')]; }
const page = `<!doctype html><meta charset=utf8><style>@font-face{font-family:P;src:url(data:font/woff2;base64,${font});font-weight:45 920}*{box-sizing:border-box}
body{margin:0;font-family:P;background:#2c5a34}#c{position:relative;width:624px;height:372px;background:repeating-linear-gradient(90deg,#3f7a3a 0 104px,#3a7236 104px 208px);overflow:hidden}
.i{position:absolute;left:400px;top:203px;width:352px;overflow:hidden;transform:scale(.602);transform-origin:0 0}.h{height:34px;display:flex;align-items:center;padding:0 10px;font-weight:800;font-size:16px}.h em{font-style:normal;font-size:17px;padding:2px 7px;border-radius:4px;margin-right:9px}
.m{padding:6px 14px 11px}.r{display:flex;justify-content:space-between;height:28px;align-items:center;font-size:18px}.r i{font-style:normal;font-size:16px;font-weight:700}.m u{display:block;height:5px;margin:1px 0;background:#9a9aa8}.m s{display:block;height:5px}
.f{position:absolute;left:12px;top:203px;width:372px;height:157px;overflow:hidden;padding:12px 16px}</style><div id=c></div><script>
const hex=n=>'#'+(n&0xffffff).toString(16).padStart(6,'0'),SH=c=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M8 6h48v28c0 14-12 21-24 26C20 55 8 48 8 34z" fill="'+c+'" stroke="#fff" stroke-width="4"/></svg>');
const px=(b,w,h,cw,ch)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.style.cssText='display:block;width:'+cw+'px;height:'+ch+'px';c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(b),x=>x.charCodeAt(0)),w,h),0,0);return c};
const tex=(p,w,h)=>px(p.b,p.W,p.H,w,h),url=(b,w,h)=>px(b,w,h,w,h).toDataURL(),put=(F,e,x,y)=>{e.style.position='absolute';e.style.left=x+'px';e.style.top=y+'px';F.append(e);return e};
const box=(w,h)=>{const e=document.createElement('div');e.style.cssText='position:absolute;overflow:hidden;width:'+w+'px;height:'+h+'px';return e};
function parts(F,list,sheets,S,dx=0){for(const p of list){let e;const l=p.look,T={Ours:S.ours,Theirs:S.theirs,Ball:S.ball,Bar:S.bar,Back:S.back}[l];
if(l=='Glint')continue;if(l=='Reel'||l=='Dial'){e=box(p.W,p.H);const q=tex(sheets[p.sheet],p.W,p.H*p.cells);q.style.transform='translateY('+-p.pose*p.H+'px)';e.append(q)}
else if(p.sheet&&sheets[p.sheet])e=tex(sheets[p.sheet],p.W,p.H);else if(T)e=tex(T,p.W,p.H);else{e=box(p.W,p.H);if(l=='Plain')e.style.background=hex(p.Ink);else if(/Crest|Club/.test(l))e.style.background='url("'+SH(l=='OurCrest'?'#1f4fb0':'#b51f2e')+'") center/contain no-repeat';
else if(l=='Dot')e.style.cssText+=';border-radius:50%;border:'+p.Edge+'px solid '+hex(p.Ink)+';background:'+(p.Fill?hex(p.Fill-1):'#fff');else{const m=tex(S.man,p.W,p.H);e.style.cssText+=';border-radius:50%;border:'+p.Edge+'px solid '+hex(p.Ink);m.style.margin=-p.Edge+'px';e.append(m)}}
put(F,e,p.X+dx,p.Y)}}
function draw(id,S,c){const F=document.getElementById('c');F.replaceChildren();
const b=box(600,104);put(F,b,12,12);b.style.borderRadius='8px';put(b,tex(S.still,600,104),0,0);put(b,tex(S.minute,S.minute.W/2,S.minute.H/2),14,6);parts(b,S.parts,S.sheets,S);put(b,tex(S.panel,150,104),450,0);const cr=new Image();cr.src=SH('#1f4fb0');cr.style.width='64px';put(b,cr,510,20);
const v0=box(600,92);put(F,v0,12,116);let v=v0;if(S.portrait){put(v0,tex(S.portrait,S.portrait.W/2,S.portrait.H/2),0,0);v=box(600-S.lead,92);put(v0,v,S.lead,0)}put(v,tex(S.plate,S.plate.W/2,S.plate.H/2),0,0);put(v,tex(S.words,S.words.W/2,S.words.H/2),0,0);parts(v,S.said,S.voiceSheets,S);
if(S.goal){const g=box(620,S.goal.h);put(F,g,12,203);g.style.transform='scale(.6)';g.style.transformOrigin='0 0';g.style.borderRadius='8px';const lay=l=>put(g,tex(l.p,l.W,l.H),l.X,l.Y);S.goal.layers.filter(l=>!l.Id.startsWith('word')).forEach(lay);put(g,tex(S.goal.side,244,S.goal.h),S.goal.sideX,0);S.goal.layers.filter(l=>l.Id.startsWith('word')).forEach(lay);parts(g,S.goal.parts,S.goal.sheets,S)}
else{const f=document.createElement('div');f.className='f';f.style.cssText='background:#'+c[0]+';color:#'+c[2]+';border-left:6px solid #'+c[4]+';border-radius:'+c[7]+'px';f.innerHTML='<div style="font-size:15px;font-weight:800;color:#'+c[4]+'">골 71′ · 역전골</div><div style="font-size:27px;font-weight:800;margin:8px 0 2px">Kim Min-Seo</div><div style="font-size:15px;color:#'+c[3]+'">도움 Araki</div><div style="font-size:16px;font-weight:700;margin-top:14px">시즌 27호 골 · 구단 통산 48골</div>';F.append(f)}
const lum=h=>{const n=parseInt(h,16);return .299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255)},i=document.createElement('div');i.className='i';i.style.cssText='background-color:#'+c[0]+';color:#'+c[2]+';border:2px solid #'+c[5]+';border-radius:'+c[7]+'px;'+(S.body?'background-image:url('+url(S.body,420,256)+');background-size:100% 100%':'');
i.innerHTML='<div class=h style="color:#'+c[6]+';background:'+(S.head?'url('+url(S.head,840,84)+') 0/100% 100%':'#'+c[1])+'"><em style="background:#'+c[4]+';color:'+(lum(c[4])>140?'#111':'#fff')+'">71′</em>경기 기록</div><div class=m><div class=r><b>우리 팀</b><b>2 : 1</b><b>상대 팀</b></div>'+[['58%','점유율','42%',58],['14','슈팅','6',70],['6','유효 슈팅','2',75],['1.84','기대 득점','0.71',72]].map(r=>'<div class=r><b>'+r[0]+'</b><i style="color:#'+c[3]+'">'+r[1]+'</i><b>'+r[2]+'</b></div><u><s style="width:'+r[3]+'%;background:#'+c[4]+'"></s></u>').join('')+'</div>';F.append(i)}
</script>`;
(async () => {
  execFileSync('dotnet', ['run', '--project', __dirname, '--', infm, path.join(tmp, 'o.json')], { stdio: 'inherit' });
  const all = JSON.parse(fs.readFileSync(path.join(tmp, 'o.json'), 'utf8')), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 624, height: 372 } });
  p.on('pageerror', e => { console.error('page', e.message); process.exitCode = 1; }); await p.setContent(page); await p.evaluate(() => document.fonts.load('700 16px P', '가A'));
  let sum = 0; const el = await p.$('#c');
  const only = (process.argv[4] || '').split(',').filter(Boolean);
  for (const id in all) { if (only.length && !only.includes(id)) continue; await p.evaluate(([id, S, c]) => draw(id, S, c), [id, all[id], C[id]]); await p.waitForTimeout(60); const f = path.join(process.env.LOOK_OUT || infm, 'ovlook-' + id + '.jpg'); await el.screenshot({ path: f, type: 'jpeg', quality: 70 }); sum += fs.statSync(f).size; }
  if (process.argv[3] && process.argv[3] !== '-') {   // the scenes of the approved sheet: left, top of each tile in the 1920 px sheet, its people row left out
    const at = { manga: [8, 0], arcade: [645, 0], depart: [1283, 0], najeon: [8, 1], jersey: [645, 1], grass: [1283, 1], block: [8, 2], pulse: [645, 2], brush: [1283, 2], alley: [8, 3], snack: [645, 3], bill: [1283, 3], groovy: [8, 4.255] };
    const src = 'data:image/jpeg;base64,' + fs.readFileSync(process.argv[3]).toString('base64');
    const cut = async (id, x, y, w, h) => { const d = await p.evaluate(async ([s, x, y, w, h]) => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = 300; c.height = 66; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, x, y, w, h, 0, 0, 300, 66); return c.toDataURL('image/jpeg', .8); }, [src, x, y, w, h]);
      const f = path.join(infm, 'ovscene-' + id + '.jpg'); fs.writeFileSync(f, Buffer.from(d.slice(23), 'base64')); sum += fs.statSync(f).size; };
    await cut('muk', 10, 143, 940, 207); await cut('glass', 966, 143, 940, 207);
    for (const id in at) await cut(id, at[id][0], 569 + at[id][1] * 282 + 48, 626, 138);
  }
  console.log('pictures', sum); await b.close(); fs.rmSync(tmp, { recursive: true });
})();
