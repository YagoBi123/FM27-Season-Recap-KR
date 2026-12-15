// Yagobi TLX. Loaded by the editor / comparison tab after mod-tactic.js.
(function(root){
  'use strict';
  const Y=root.YG, api={};
  if (!Y?.mods?.tactic?.tlx) return;
  // Read the already loaded lab. No DOM, timer, network or storage on import.
  const B = Y.mods.tactic.tlx;
  const own = (obj,k) => obj != null && Object.prototype.hasOwnProperty.call(obj,k);
  const word = v => typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
  const asList = xs => Array.isArray(xs) ? xs : [];
  const fallback = 'FM에서 확인';
  const shapes = Y.mods.tactic.FORMS;
  const mNames = ['극단적 수비형','수비형','신중형','균형','지배형','공격형','극단적 공격형'];
  function bareTI(v) { return word(v).split('(')[0].trim(); }
  function mindset(v) {
    const k = bareTI(v);
    if (/^[1-7]$/.test(k)) return mNames[+k-1];
    const n = B.fmMind(k).replace(/^일반형$/, '균형');
    return mNames.includes(n) ? n : '';
  }
  function mentalityOptions() {
    return mNames.map(name => ({key:name, name, pct:name === '공격형' ? B.FX272['플레이 성향'] : null}));
  }

  // Korean labels in FM order from Lab 10.11 fTV / fNormal / tSeq.
  // Keys are human words, independent of private binary encoding.
  const tiWords = {
    PassingDirectness:['아주 짧게', '짧게', '보통', '더 다이렉트하게', '훨씬 더 다이렉트하게'],
    Tempo:['더욱 낮게', '낮게', '보통', '높게', '더욱 높게'],
    TacticWidth:['매우 좁게', '좁게', '보통', '넓게', '매우 넓게'],
    AttackingTransition:['진형 유지', '보통', '역습'],
    CreativeFreedom:['전술대로 플레이', '균형', '자유롭게 플레이'],
    TimeWasting:['자제', '보통', '자주'],
    StoppageStrategy:['인플레이 상황 유지', '세트피스 유도'],
    Patience:['얼리 크로스', '보통', '침착하게 골 찬스 창출'],
    ShotsFromDistance:['자제', '균형', '장려'],
    CrossingStyle:['균형', '높은 크로스', '채찍 같은 크로스', '낮은 크로스'],
    Dribbling:['자제', '균형', '장려'],
    SupportingRuns:['균형', '왼쪽 오버랩', '오른쪽 오버랩', '양쪽 측면 오버랩', '왼쪽 언더랩', '오른쪽 언더랩', '양쪽 측면 언더랩', '왼쪽 오버랩 · 오른쪽 언더랩', '오른쪽 오버랩 · 왼쪽 언더랩'],
    ProgressThrough:['균형', '왼쪽', '중앙', '오른쪽', '양쪽 측면'],
    PassReception:['발밑으로 패스', '균형', '공간 침투 패스'],
    BuildUpStrategy:['압박 돌파', '균형', '압박 회피'],
    GoalKicks:['짧게', '혼합', '길게'],
    GoalkeeperDistributionSpeed:['천천히 배급', '균형', '빠르게 배급'],
    GoalkeeperDistributionTarget:['균형', '센터백', '풀백', '측면', '상대 수비 뒷공간', '플레이메이커', '타깃형 포워드', '원본 지정 선수'],
    LineOfEngagement:['낮은 블록', '중간 블록', '강한 압박'],
    DefensiveLine:['더욱 낮게', '낮게', '보통', '높게', '더욱 높게'],
    DefensiveLineBehaviour:['더 낮은 위치로', '균형', '더 높은 위치로'],
    PressingTrigger:['훨씬 덜 자주', '덜 자주', '보통', '더 자주', '훨씬 더 자주'],
    DefensiveTransition:['재정비', '보통', '역압박'],
    Tackling:['서서 수비하라', '보통', '강하게 태클하라'],
    PreventGKShort:['아니요', '예'],
    PressingTrap:['안으로 유도', '균형', '밖으로 유도'],
    CrossEngagement:['크로스 차단', '균형', '크로스 허용']
  };
  function tiFields() {
    return Object.keys(B.FM_TI_KO).map(field => {
      const [phase,name] = B.FM_TI_KO[field];
      return {field, name, phase, group:phase === 'ip' ? '공 소유 시' : '공 미소유 시'};
    });
  }
  function tiOptions(field) {
    if (!own(tiWords,field)) return [];
    const [phase,label] = B.FM_TI_KO[field], top = fxTop(field);
    return tiWords[field].map(name => {
      const direct = field === 'PassingDirectness' && /다이렉트/.test(name);
      const pct = top && (name === top.name || direct) ? top.pct : null;
      return {field, label, key:name, name, phase, group:phase === 'ip' ? '공 소유 시' : '공 미소유 시',
        pct, basis:direct ? '더 다이렉트하게 이상 합계' : pct == null ? '' : '상위 50개',
        preserveOnly:name === '원본 지정 선수'};
    });
  }
  function tiKey(field,v) {
    const k = word(v), values = B.FM_TI_VAL[field];
    return own(values,k) ? values[k] : k;
  }
  function tiLabel(field,v) {
    const k = tiKey(field,v);
    return own(tiWords,field) && tiWords[field].includes(k) ? k : fallback;
  }
  function readTI(src) {
    const result = {};
    for (const k of Object.keys(B.FM_TI_KO)) {
      const value = own(src,k) && tiKey(k,src[k]);
      // tlx-v1c: an FM option id we have no word for yet stays unknown ('FM에서 확인'), never a raw number
      if (value && tiWords[k].includes(value)) result[k] = value;
    }
    return result;
  }
  function planTI(src) {
    const result = readTI(src);
    const put = (f,v) => { if (!result[f] && tiWords[f].includes(v)) result[f] = v; };
    // sig.ti is a Korean plan. Do not invent a choice for an ambiguous note.
    for (const {field,phase,name} of tiFields()) {
      const raw = bareTI(src?.[phase+'|'+name]);
      if (!raw) continue;
      const v = raw.split(' · ')[0];
      const aliases = {
        PassingDirectness:{'더 직선적으로':'더 다이렉트하게','길게':'훨씬 더 다이렉트하게','발밑 위주':'짧게'},
        TacticWidth:{'아주 좁게':'매우 좁게','약간 좁게':'좁게','약간 넓게':'넓게','아주 넓게':'매우 넓게'},
        CreativeFreedom:{'보통':'균형','약간 자유롭게':'자유롭게 플레이'},
        ShotsFromDistance:{'보통':'균형'}, Dribbling:{'드리블 장려':'장려'},
        CrossingStyle:{'섞어서':'균형'},
        SupportingRuns:{'양쪽 측면':'양쪽 측면 오버랩'},
        BuildUpStrategy:{'보통':'균형','길게 보내기':'압박 회피','직선적으로':'압박 회피','압박 뚫고 나가기':'압박 돌파'},
        DefensiveLine:{'약간 높게':'높게','약간 낮게':'낮게'},
        CrossEngagement:{'적극적으로':'크로스 차단'}, Tackling:{'서서 막기':'서서 수비하라'},
        PreventGKShort:{'허용':'아니요','막기':'예'}
      };
      put(field,aliases[field]?.[v] || B.FM_TI_V[name]?.[v] || v);
      if (field === 'PassingDirectness') {
        if (/공간으로/.test(raw)) put('PassReception','공간 침투 패스');
        if (/발밑/.test(raw)) put('PassReception','발밑으로 패스');
      }
      if (field === 'GoalkeeperDistributionTarget') {
        if (/센터백/.test(raw)) put(field,'센터백');
        if (/풀백/.test(raw)) put(field,'풀백');
        if (/빠르게/.test(raw)) put('GoalkeeperDistributionSpeed','빠르게 배급');
        if (/천천히/.test(raw)) put('GoalkeeperDistributionSpeed','천천히 배급');
      }
    }
    if (/침착/.test(word(src?.['ip|침착성']))) put('Patience','침착하게 골 찬스 창출');
    return result;
  }

  // English words from Lab 10.11, keyed only by roles offered by the local lab.
  const enRole = {
    n_gk:'Goalkeeper',
    n_cb:'Centre-Back',
    n_fbip:'Full-Back',
    n_ifb:'Inside Full-Back',
    n_wbip:'Wing-Back',
    n_dmip:'Defensive Midfielder',
    n_cmip:'Central Midfielder',
    n_wmip:'Wide Midfielder',
    n_wgip:'Winger',
    n_if:'Inside Forward',
    n_isw:'Inside Winger',
    n_amip:'Attacking Midfielder',
    n_chm:'Channel Midfielder',
    n_dlf:'Deep-Lying Forward',
    n_cfip:'Centre Forward',
    n_bpgk:'Ball-Playing Goalkeeper',
    n_nngk:'No-Nonsense Goalkeeper',
    n_acb:'Advanced Centre-Back',
    n_bpcb:'Ball-Playing Centre-Back',
    n_wcb:'Wide Centre-Back',
    n_ocb:'Overlapping Centre-Back',
    n_dlp:'Deep-Lying Playmaker',
    n_b2b:'Box-To-Box Midfielder',
    n_wcm:'Wide Central Midfielder',
    n_ap:'Advanced Playmaker',
    n_tgf:'Target Forward',
    n_pch:'Poacher',
    n_nncb:'No-Nonsense Centre-Back',
    n_chf:'Channel Forward',
    n_fr:'Free Role',
    n_hb:'Half Back',
    n_awb:'Advanced Wing-Back',
    n_f9:'False Nine',
    n_ss:'Second Striker',
    n_wpm:'Playmaking Winger',
    n_iwb:'Inside Wing-Back',
    n_plwb:'Playmaking Wing-Back',
    n_wf:'Wide Forward',
    n_b2bp:'Box-To-Box Playmaker',
    n_mpm:'Midfield Playmaker',
    n_lhk:'Line-Holding Goalkeeper',
    n_skp:'Sweeper Keeper',
    n_ccb:'Covering Centre-Back',
    n_scb:'Stopping Centre-Back',
    n_cwcb:'Covering Wide Centre-Back',
    n_swcb:'Stopping Wide Centre-Back',
    n_fb:'Full-Back',
    n_hfb:'Holding Full-Back',
    n_pfb:'Pressing Full-Back',
    n_wb:'Wing-Back',
    n_hwb:'Holding Wing-Back',
    n_pwb:'Pressing Wing-Back',
    n_dm:'Defensive Midfielder',
    n_ddm:'Dropping Defensive Midfielder',
    n_pdm:'Pressing Defensive Midfielder',
    n_sdm:'Screening Defensive Midfielder',
    n_wcdm:'Wide Covering Defensive Midfielder',
    n_cm:'Central Midfielder',
    n_pcm:'Pressing Central Midfielder',
    n_scm:'Screening Central Midfielder',
    n_wccm:'Wide Covering Central Midfielder',
    n_twm:'Tracking Wide Midfielder',
    n_wm:'Wide Midfielder',
    n_wowm:'Wide Outlet Wide Midfielder',
    n_am:'Attacking Midfielder',
    n_coam:'Central Outlet Attacking Midfielder',
    n_soam:'Splitting Outlet Attacking Midfielder',
    n_tam:'Tracking Attacking Midfielder',
    n_iow:'Inside Outlet Winger',
    n_twg:'Tracking Winger',
    n_wowg:'Wide Outlet Winger',
    n_wg:'Winger',
    n_cf:'Centre Forward',
    n_tcf:'Tracking Centre Forward',
    n_cocf:'Central Outlet Centre Forward',
    n_socf:'Splitting Outlet Centre Forward'
  };
  function roleEnglish(k) { return own(enRole,k) ? enRole[k] : ''; }
  function roleLabel(k) {
    return own(Y.SC_ROLES,k) ? B.FM_KO[k] || B.roleName(k,1) : fallback;
  }
  function posId(pos) {
    const p = B.fmPos(word(pos));
    return p ? p.row + '_' + p.lane : '';
  }
  function posWord(id) {
    const [row,lane] = word(id).split('_');
    if (row === 'GK') return 'GK';
    if (!lane) return '';
    if (row === 'DM' && lane.length === 1 && lane !== 'C') return 'WB'+lane;
    return row+(lane.length === 2 ? 'C'+lane[0] : lane);
  }
  function placeKind(pos,form) {
    const p = B.fmPos(word(pos));
    // Explicit DL/DR are full-back positions. Five-back template wing-backs use WBL/WBR.
    return p ? B.kindOf(p.row,p.lane,p.row==='D' ? '' : form) : '';
  }
  function roleNorm(v) {
    return word(v).toLowerCase().replace(/center/g,'centre')
      .replace(/\s*\((ip|oop|in possession|out of possession|공격 시|수비 시)\)$/, '')
      .replace(/[\s()·_-]/g,'');
  }
  function matchRole(value,kind,phase) {
    const v = word(value);
    if (!kind || !v) return '';
    const choices = B.slotRoles(kind,phase);
    const key = own(Y.SC_ROLES,v) ? v : B.roleKey(v);
    if (choices.includes(key)) return key;
    const n = roleNorm(v);
    return choices.find(k => n && [roleEnglish(k),roleLabel(k),B.roleAb(k),B.roleName(k,1)]
      .some(x => roleNorm(x) === n)) || '';
  }
  function findSlot(t,id) {
    const slots = asList(t?.slots);
    if (Number.isInteger(id)) return slots[id];
    const key = word(id?.key ?? id);
    return key && (slots.find(s => s?.key === key) || slots.find(s => s?.ipPos === key));
  }
  // SLOT_ROLES is by kind. Lab 10.11 rules27 narrows a few exact centre lanes.
  const laneExclusions = {
    DC:['n_wcb','n_ocb','n_swcb','n_cwcb'], DMC:['n_b2b','n_b2bp','n_wcdm'],
    MC:['n_wcm','n_wccm'], STC:['n_socf']
  };
  function legalLane(pos,key) { return !laneExclusions[pos]?.includes(key); }
  function roleOptions(t,id,phase) {
    const slot = findSlot(t,id);
    if (!slot || !['ip','oop'].includes(phase)) return [];
    const kind = placeKind(slot[phase+'Pos'],phase === 'ip' ? t.form : t.oopForm);
    const dataset = B.FX_ROLE272[kind];
    return B.slotRoles(kind,phase).filter(k => legalLane(slot[phase+'Pos'],k)).map(key => {
      // The 4-back tallies are counts, not percentages. WB and DM are group rates.
      const group = phase === 'ip' && ['n_wbip','n_awb'].includes(key) ? '윙백형' :
        phase === 'oop' && key === 'n_ddm' ? 'DM → CB' :
        phase === 'ip' ? ({n_bpgk:'BGK',n_bpcb:'BCB'})[key] : null;
      const pct = group && dataset?.[0] === group ? dataset[1] : null;
      const full = B.roleName(key);
      const countName = key === 'n_wbip' ? '윙백 (지원)' : key === 'n_amip' ? '공격형 미드필더' : full;
      const count = phase === 'ip' ? B.META272.roles.find(x => x[0] === countName)?.[1] ?? null : null;
      return {key, name:roleLabel(key), ab:B.roleAb(key), phase, pct, count,
        basis:pct == null ? '' : B.META272.roleH+' · '+group};
    });
  }

  const origins = new WeakMap(), history = new WeakMap();
  let lastFM;
  function libOf(t) { return origins.get(t)?.lib || Y.mods.taclib; }
  function filesOf(lib) { return lib?.files || lib || {}; }
  function shape(n) {
    const s = word(n).match(/\d(?:-\d){1,5}/)?.[0];
    return s || '';
  }
  function planShape(entry) { return shape(entry?.sig?.f) || shape(entry?.fm); }
  function awayShape(entry) { return shape(word(entry?.fm).split('/')[1]) || planShape(entry); }
  function closest(files,form,oopForm,mental) {
    if (!form) return '';
    const list = Object.keys(files).filter(k => planShape(files[k]) === form && files[k]?.sig?.r);
    const score = k => Number(awayShape(files[k]) === oopForm)*2 + Number(mindset(files[k].sig.m) === mental);
    return list.sort((a,b) => score(b)-score(a))[0] || '';
  }
  function planPlaces(key,entry,s) {
    // The supplied plan and the FM preset sometimes place a nominal CM at DM,
    // or put the same winger at AM in possession and at M without the ball.
    let ip = posWord(s.id), oop;
    if (s.k === 'WB') ip = 'WB'+s.side;
    if (entry.fm && own(shapes,entry.sig.f)) {
      const f = entry.sig.f;
      if (s.k === 'WM') ip = 'AM'+s.side;
      if (s.k === 'CM' && ['4-4-2','4-4-1-1','3-4-3','5-4-1'].includes(f)) ip = 'DM'+ip.slice(1);
      if (f === '5-3-2') ip = ({M_LC:'DMC',M_C:'MCL',M_RC:'MCR'})[s.id] || ip;
      if (f === '3-5-2' && shape(entry.fm) === '5-2-1-2')
        ip = ({DM_C:'DMCR',M_LC:'DMCL',M_RC:'AMC'})[s.id] || ip;
      if ((/^(4-4|4-1-4|4-2-2)/.test(awayShape(entry))) && /^AMC?[LR]$/.test(ip))
        oop = 'M'+s.side;
      if (key === '442m') oop = ({DMCL:'DMCR',DMCR:'DMCL'})[ip] || oop;
    }
    return {ipPos:ip,oopPos:oop || ip};
  }
  function planRole(value,pos,form,ph) {
    const kind = placeKind(pos,form);
    const match = matchRole(value,kind,ph);
    if (match && legalLane(pos,match)) return match;
    const twin = ({
      ST:{n_socf:'n_cocf'}, DM:{...B.DM_TWIN,n_chm:'n_b2b'}, W:{n_wmip:'n_wgip',n_twm:'n_twg'},
      WM:{n_twg:'n_twm',n_wowg:'n_wowm',n_wg:'n_wm',n_tam:'n_twm'}
    })[kind]?.[value];
    return twin && legalLane(pos,twin) && B.slotRoles(kind,ph).includes(twin) ? twin : '';
  }
  function cleanPI(xs) {
    return [...new Set(asList(xs).filter(x => typeof x === 'string').map(word).filter(Boolean))];
  }
  function fromLib(key,lib) {
    lib = lib || Y.mods.taclib;
    const files = filesOf(lib), e = own(files,key) && files[key];
    if (!e?.sig?.r) return null;
    const form = planShape(e), oopForm = awayShape(e);
    const places = own(shapes,form) ? B.slotsOf(form) : Object.keys(e.sig.r).map(id => ({id}));
    const slots = places.slice(0,11).map(s => {
      const {ipPos,oopPos} = planPlaces(key,e,s), pair = e.sig.r[s.id] || [];
      return {key:s.id, name:'', ipPos, ipRole:planRole(pair[0],ipPos,form,'ip'),
        oopPos, oopRole:planRole(pair[1],oopPos,oopForm,'oop'), oopGuess:false, pi:[]};
    });
    const t = {name:word(e.name), form, oopForm, mentality:mindset(e.sig.m), slots,
      ti:readTI(planTI(e.sig.ti)), src:'lib', libKey:word(key)};
    origins.set(t,{lib});
    return t;
  }

  function decodeModel(obj,live,lib) {
    const a = obj || {}, src = live ? 'fm' : ['fm','lib','fmf'].includes(a.src) ? a.src : 'json';
    const given = live ? a.men : a.slots;
    const men = asList(given).slice(0,11);
    const shapeOf = k => B.fmShapeOf(men.map(m => B.fmPos(word(m?.[k]))));
    const form = shape(live ? a.ip : a.form) || shapeOf('ipPos');
    const oopForm = shape(live ? a.oop : a.oopForm) || shapeOf('oopPos') || form;
    const mentality = mindset(a.mentality);
    const files = filesOf(lib), libKey = live ? closest(files,form,oopForm,mentality) : word(a.libKey);
    const reference = live && libKey && fromLib(libKey,lib);
    const grid = own(shapes,form) ? B.slotsOf(form) : [];
    if (!live && !Array.isArray(given)) grid.forEach(s => men.push({key:s.id,ipPos:s.k==='WB'?'WB'+s.side:posWord(s.id)}));
    const used = new Set();
    const slots = men.map((v,i) => {
      const m = v || {}, raw = word(m.key);
      const ipId = posId(m.ipPos) || (!live && !own(m,'ipPos') && grid.find(s => s.id === raw)?.id) || '';
      let key = (!live && /^[\w-]+$/.test(raw) && raw) || ipId || posId(m.oopPos) || 'slot-'+i;
      while (used.has(key)) key += '-'+i;
      used.add(key);
      const ipPos = posWord(ipId), ref = reference && (reference.slots.find(s => s.ipPos === ipPos)
        || reference.slots.find(s => s.key === key));
      const oopPos = posWord(posId(m.oopPos)) || (live ? ref?.oopPos || '' : own(m,'oopPos') ? '' : ipPos);
      const ipName = B.fmRoleTxt(m,'ipRole'), oopName = B.fmRoleTxt(m,'oopRole');
      const candidate = matchRole(ipName,placeKind(ipPos,form),'ip');
      const ipRole = legalLane(ipPos,candidate) ? candidate : '';
      let oopRole = matchRole(oopName,placeKind(oopPos,oopForm),'oop');
      if (!legalLane(oopPos,oopRole)) oopRole='';
      let oopGuess = !live && !!m.oopGuess && !!oopRole;
      if (live && !oopName && ref?.oopRole) {
        oopRole = planRole(ref.oopRole,oopPos,oopForm,'oop');
        oopGuess = !!oopRole;
      }
      const slot = {key, name:word(m.name), ipPos, ipRole, oopPos, oopRole, oopGuess, pi:cleanPI(m.pi)};
      if (m.piEdited === true) slot.piEdited = true;
      if (typeof m.piUnknown === 'boolean') slot.piUnknown = m.piUnknown;
      return slot;
    });
    const t = {name:word(a.name),form,oopForm,mentality,slots,ti:readTI(a.ti),src};
    if (libKey) t.libKey = libKey;
    return t;
  }
  function fromFM(mine,lib) {
    lib = lib || Y.mods.taclib;
    const t = decodeModel(mine,true,lib);
    const record = {lib, fm:JSON.stringify(t)};
    origins.set(t,record);
    if (t.slots.length) lastFM = record;
    return t;
  }
  function fromJSON(obj) {
    if (typeof obj === 'string') {
      try { obj = JSON.parse(obj); } catch (_) { obj = null; }
    }
    const t = decodeModel(obj,false);
    if (origins.has(obj)) origins.set(t,origins.get(obj));
    return t;
  }
  // Only data is serialized. File bytes and undo stacks stay in WeakMaps.
  function toJSON(t) { return decodeModel(t,false); }
  function storageKey(career) {
    if (career && typeof career === 'object') career = career.career || career.club;
    const k = word(career);
    return !k ? '' : k.startsWith('yagobi.tlx.') ? k : 'yagobi.tlx.'+k;
  }
  function loadSlot(career,side) {
    const k = storageKey(career);
    if (!k || !['A','B'].includes(side)) return null;
    try {
      const pair = JSON.parse(root.localStorage.getItem(k) || '{}');
      return Array.isArray(pair?.[side]?.slots) ? fromJSON(pair[side]) : null;
    } catch (_) { return null; }
  }
  function saveSlot(career,side,t) {
    const k = storageKey(career);
    if (!k || !['A','B'].includes(side) || t === undefined || (t != null && !Array.isArray(t.slots))) return false;
    try {
      const store = root.localStorage, other = side === 'A' ? 'B' : 'A';
      const old = JSON.parse(store.getItem(k) || '{}');
      const pair = {[other]:old?.[other] || null,[side]:t ? toJSON(t) : null};
      store.setItem(k,JSON.stringify(pair));
      return true;
    } catch (_) { return false; }
  }

  const maxUndo = 32;
  function replaceModel(t,copy) {
    for (const k of Object.keys(t)) if (!own(copy,k)) delete t[k];
    Object.assign(t,copy);
  }
  function edit(t,fn) {
    if (!Array.isArray(t?.slots)) return t;
    const before = JSON.stringify(t);
    fn();
    if (before !== JSON.stringify(t)) {
      const h = history.get(t) || {undo:[],redo:[]};
      h.undo.push(before);
      if (h.undo.length > maxUndo) h.undo.shift();
      h.redo.length = 0;
      history.set(t,h);
    }
    return t;
  }
  function travel(t,from,to) {
    const h = history.get(t);
    if (h?.[from].length) {
      h[to].push(JSON.stringify(t));
      replaceModel(t,JSON.parse(h[from].pop()));
    }
    return t;
  }
  function undo(t) { return travel(t,'undo','redo'); }
  function redo(t) { return travel(t,'redo','undo'); }
  function canUndo(t) { return !!history.get(t)?.undo.length; }
  function canRedo(t) { return !!history.get(t)?.redo.length; }
  function resetToFM(t) {
    const record = origins.get(t)?.fm ? origins.get(t) : lastFM;
    if (!record) return t || null;
    const copy = JSON.parse(record.fm);
    if (!t) { origins.set(copy,record); return copy; }
    return edit(t,() => replaceModel(t,copy));
  }
  function setRole(t,id,phase,value) {
    const slot = findSlot(t,id), k = word(value?.key ?? value);
    if (!slot || !roleOptions(t,id,phase).some(r => r.key === k)) return t;
    return edit(t,() => {
      slot[phase+'Role'] = k;
      if (phase === 'oop') slot.oopGuess = false;
    });
  }
  function setTI(t,field,value) {
    if (!own(tiWords,field)) return t;
    const k = tiKey(field,value?.key ?? value);
    if (!tiWords[field].includes(k) || k === '원본 지정 선수') return t;
    return edit(t,() => { (t.ti || (t.ti = {}))[field] = k; });
  }
  function setMentality(t,value) {
    const k = mindset(value?.key ?? value);
    return k ? edit(t,() => { t.mentality = k; }) : t;
  }
  function setPI(t,id,values) {
    const slot = findSlot(t,id);
    if (!slot || !Array.isArray(values) || values.some(v => typeof v !== 'string')) return t;
    return edit(t,() => { slot.pi = cleanPI(values); slot.piEdited = true; if (slot.piUnknown) slot.piUnknown = false; });
  }

  Object.assign(api, {credit:'자료 협조 FMAX 연구소',fromFM,fromLib,fromJSON,toJSON,saveSlot,loadSlot,roleOptions,roleLabel,
    roleEnglish,tiFields,tiOptions,tiLabel,mentalityOptions,setRole,setTI,setPI,setMentality,
    undo,redo,canUndo,canRedo,resetToFM});
  // Compare the same player first. Anonymous presets and duplicate names
  // fall back to a slot, then to the nearest still-unpaired place on the grid.
  function cmpSlots(t) {
    return Array.isArray(t?.slots) ? t.slots.filter(s => s && typeof s === 'object').slice(0, 11) : [];
  }
  function cmpPair(a, b) {
    const left = cmpSlots(a), right = cmpSlots(b), linked = new Map(), taken = new Set();
    for (const field of ['name', 'key', 'ipPos']) {
      const id = s => String(s[field] ?? '').trim();
      for (const x of left) {
        const key = id(x);
        if (linked.has(x) || !key || left.filter(s => id(s) === key).length !== 1) continue;
        const hit = right.filter(s => id(s) === key);
        if (hit.length === 1 && !taken.has(hit[0])) {
          linked.set(x, hit[0]);
          taken.add(hit[0]);
        }
      }
    }
    const grid = s => {
      const p = B.fmPos(s.ipPos);
      return p && [['GK','D','DM','M','AM','ST'].indexOf(p.row), ['L','LC','C','RC','R'].indexOf(p.lane)];
    };
    const pairs = [];
    for (const x of left) if (!linked.has(x)) {
      for (const y of right) if (!taken.has(y)) {
        const p = grid(x), q = grid(y);
        if (!p || !q || Boolean(p[0]) !== Boolean(q[0])) continue;
        const d = 4 * (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
        const k = [p.join(''), q.join('')].sort().join('/');
        pairs.push({x,y,d,k});
      }
    }
    pairs.sort((m,n) => m.d - n.d || m.k.localeCompare(n.k));
    for (const {x,y} of pairs) if (!linked.has(x) && !taken.has(y)) {
      linked.set(x,y);
      taken.add(y);
    }
    return left.map(x => [x, linked.get(x)]).concat(right.filter(y => !taken.has(y)).map(y => [null,y]));
  }
  function cmpPlace(s, phase, form) {
    const p = B.fmPos(s?.[phase + 'Pos']);
    if (!p) return '';
    const kind = B.kindOf(p.row,p.lane,form || '');
    const side = p.lane[0], wide = {FB:'B',WB:'WB',WM:'M',W:'W'}[kind];
    const ko = B.EZ_POS[wide ? side + wide : kind] || kind;
    return (p.lane.length === 2 ? (side === 'L' ? '왼쪽 ' : '오른쪽 ') : '') + ko;
  }
  function cmpMind(t) {
    return B.fmMind(t?.mentality).split(' (')[0].trim();
  }
  function cmpTi(t, field) {
    const v = t?.ti?.[field];
    return v == null || v === '' ? '' : tiLabel(field, v) || 'FM에서 확인';
  }
  function diff(a, b) {
    const out = [], pi = [];
    function add(grp,k,x,y) {
      if (x !== y) out.push({grp,k,a:x || '—',b:y || '—'});
    }
    add('모양','공 있을 때', a?.form || '', b?.form || '');
    add('모양','공 없을 때', a?.oopForm || '', b?.oopForm || '');
    add('모양','플레이 성향',cmpMind(a),cmpMind(b));
    const personal = s => Array.isArray(s?.pi) ?
      [...new Set(s.pi.filter(p => typeof p === 'string').map(p => p.trim()).filter(Boolean))].sort().join(' · ') : '';
    for (const [x,y] of cmpPair(a,b)) {
      const who = x?.name || y?.name || cmpPlace(x,'ip',a?.form) || cmpPlace(y,'ip',b?.form) || '자리';
      for (const ph of ['ip','oop']) {
        const pos = ph + 'Pos', role = ph + 'Role', withBall = ph === 'ip';
        const placeA = cmpPlace(x,ph,withBall ? a?.form : a?.oopForm);
        const placeB = cmpPlace(y,ph,withBall ? b?.form : b?.oopForm);
        if (x && y && x[pos] === y[pos] && x[role] === y[role]) continue;
        function value(s,place) {
          if (!s) return '';
          const r = s[role] ? roleLabel(s[role]) : 'FM에서 확인';
          return (placeA !== placeB && place ? place + ' · ' : '') + r +
            (!withBall && s.oopGuess ? ' (추정)' : '');
        }
        add('역할',who + (withBall ? ' · 공 있을 때' : ' · 공 없을 때'),value(x,placeA),value(y,placeB));
      }
      const left = personal(x), right = personal(y);
      if (left !== right) pi.push({grp:'개인 지침',k:who,a:left || '없음',b:right || '없음'});
    }
    for (const field of Object.keys(B.FM_TI_KO)) {
      const x = cmpTi(a,field), y = cmpTi(b,field);
      const unknown = x === 'FM에서 확인' && x === y && String(a?.ti?.[field]) !== String(b?.ti?.[field]);
      add('팀 지침',B.FM_TI_KO[field][1],x,unknown ? '다른 값 · FM에서 확인' : y);
    }
    return out.concat(pi);
  }
  function changes(t,base) { return diff(base,t).length; }

  // Only FX272 supplies rates. FX_ROWS supplies FM control names, never
  // historical percentages or the user's selected version of the meta table.
  const cmpFx = Object.keys(B.FX272).map(name => {
    const r = B.FX_ROWS.find(row => row[1] === name);
    const field = Object.keys(B.FM_TI_KO).find(f => B.FM_TI_KO[f][1] === r[6][1]);
    const target = field === 'PassingDirectness' ? '더 다이렉트하게' :
      field === 'TacticWidth' ? '매우 좁게' : r[6][2];
    return {name,field,value:target};
  });
  function fxTop(field) {
    const row = field && cmpFx.find(r => r.field === field);
    if (row) return {name:row.value,pct:B.FX272[row.name]};
    // Two additional FM options have explicit counts in the 27.2 top 50,
    // but are not among the 14 comparisons (cross style ≠ defending crosses).
    const extra = field === 'CrossingStyle' ? '낮은 크로스' : field === 'PassReception' ? '공간 침투 패스' : '';
    const count = extra && B.META272.ti.find(pair => pair[0] === extra);
    return count ? {name:extra,pct:count[1] / 50 * 100} : null;
  }
  function cmpBack(t) {
    let form = String(t?.oopForm || '');
    if (!/\d\s*-\s*\d/.test(form)) {
      const ps = cmpSlots(t).map(s => B.fmPos(s.oopPos));
      form = ps.length === 11 && ps.every(Boolean) ? B.fmShapeOf(ps) : '';
    }
    const m = /(\d)\s*-\s*\d/.exec(form);
    return m ? m[1] + '백' : '';
  }
  function metaMatch(t) {
    const rows = cmpFx.map(({name,field,value}) => {
      const back = name === '수비할 때';
      const mine = (back ? cmpBack(t) : field ? cmpTi(t,field) : cmpMind(t)) || 'FM에서 확인';
      const pass = field === 'PassingDirectness';
      const top = back ? '5백' : pass ? '더 다이렉트하게 이상' : value;
      const same = mine === (back ? top : value) || (pass && mine === '훨씬 더 다이렉트하게');
      return {name,mine,top,pct:B.FX272[name],same};
    });
    return {hit:rows.filter(r => r.same).length,of:rows.length,rows};
  }
  function cmpFam(t,base) {
    const delta = diff(base,t);
    const shape = delta.some(r => r.grp === '모양' && r.k !== '플레이 성향');
    const hint = !delta.length ? '그대로' : shape || delta.length >= 5 ? '많이 ↓' : '조금 ↓';
    const reason = !delta.length ? '바뀐 항목이 없어요.' : shape ?
      '공을 가졌을 때나 잃었을 때의 대형이 달라져요.' :
      '대형은 같고 역할·성향·지침 중 ' + delta.length + '개가 달라져요. 5개부터 영향이 크다고 봐요.';
    return {hint,reason};
  }
  function famHint(t,base) { return cmpFam(t,base).hint; }
  function famReason(t,base) { return cmpFam(t,base).reason; }
  Object.assign(api, {diff,changes,metaMatch,famHint,famReason});

  // G3. One save at a time: the native reply identifies a request only by its raw name.
  let savingFmf = false, expiredFmf;
  const uncertainFmf = new Set();
  function fmfWait(start, onTimeout) {
    return new Promise(resolve => {
      let done = false, timer, clean;
      const finish = result => {
        if (done) return;
        done = true;
        expiredFmf = null;
        if (timer != null) clearTimeout(timer);
        if (clean) clean();
        resolve(result);
      };
      // No timers during a match. A later explicit request can retire a stale wait.
      const m = window.YG.state?.data?.liveMatch?.match, end = Date.now() + 15000;
      expiredFmf = () => { if (!done && Date.now() >= end) finish(onTimeout()); };
      if ((!m || m.done) && typeof setTimeout === 'function')
        timer = setTimeout(() => { if (!done) finish(onTimeout()); }, 15000);
      try { start(finish, fn => { clean = fn; }); }
      catch (_) { finish({ok:false, why:'send'}); }
    });
  }

  function fmfPost(name, data) {
    return fmfWait((finish, cleanup) => {
      // 원터치 installs its handler by assignment, including while our request is pending.
      const w = window, k = 'yTacFmf', old = Object.getOwnPropertyDescriptor(w, k);
      if (old && (!old.configurable || !old.writable)) return finish({ok:false, why:'callback'});
      let other = w[k], replaced = false;
      function receive(ok, raw, msg) {
        if (raw === name) {
          const r = {ok:ok === true, name:raw, msg:msg || ''};
          if (!r.ok) r.why = 'host';
          finish(r);
        } else if (typeof other === 'function') other.call(w, ok, raw, msg);
      }
      const get = () => receive;
      Object.defineProperty(w, k, {
        get, set(fn) { if (fn !== receive) { other = fn; replaced = true; } },
        enumerable:old ? old.enumerable : true, configurable:true
      });
      cleanup(() => {
        if (Object.getOwnPropertyDescriptor(w, k)?.get !== get) return;
        if (old) Object.defineProperty(w, k, {...old, value:other});
        else { delete w[k]; if (replaced) w[k] = other; }
      });
      const text = 'tac:fmf:' + name + '\n' + btoa(String.fromCharCode(...data));
      if (typeof w.YG.hostMessage === 'function') {
        if (!w.YG.hostMessage(text)) finish({ok:false, why:'nohost'});
      } else if (w.chrome?.webview?.postMessage) w.chrome.webview.postMessage(text);
      else finish({ok:false, why:'nohost'});
    }, () => {
      uncertainFmf.add(name);
      return {ok:false, why:'timeout', name, msg:'저장 결과를 받지 못했어요. 전술 폴더를 확인해 주세요.'};
    });
  }

  function fmfBytes(b, picked = false) {
    const tag = Object.prototype.toString.call(b);
    if ((tag !== '[object Uint8Array]' && tag !== '[object ArrayBuffer]') ||
        b.byteLength < (picked ? 45 : 200) || b.byteLength > (picked ? 524288 : 16384)) return null;
    const a = new Uint8Array(b).slice();
    const tag4 = String.fromCharCode(...a.subarray(2,6));
    if (a[0] !== 2 || a[1] !== 1 || (picked && a[6] !== 8)) return null;
    return tag4 === 'afe.' || (picked && tag4 === 'fmf.') ? a : null;
  }
  function fmfBase(t, files, key) {
    const keys = Object.keys(files);
    if (key != null && !keys.includes(key)) return null;
    const i = keys.indexOf(t.libKey);
    if (i > 0) keys.unshift(...keys.splice(i,1));
    for (const k of key != null ? [key] : keys) {
      const f = files[k];
      if (f?.sig?.f !== t.form || typeof f.b64 !== 'string' || f.b64.length > 22000) continue;
      try {
        const b = fmfBytes(Uint8Array.from(atob(f.b64), ch => ch.charCodeAt(0)));
        if (b) return b;
      } catch (_) { /* skip a malformed library entry */ }
    }
    return null;
  }
  function fmfTitle(title, files) {
    const plain = String(title || '').replace(/[\x00-\x1f<>:"/\\|?*\u2028\u2029]/g,' ')
      .replace(/\s+/g,' ').trim().replace(/^야고비(?: |$)/,'').replace(/\.fmf$/i,'').replace(/^[. ]+|[. ]+$/g,'');
    const clip = max => ('야고비 ' + (plain || '전술')).slice(0,max).replace(/[\uD800-\uDBFF]$/,'').replace(/[. ]+$/,'');
    const name = clip(60);
    return Object.values(files).some(f => f?.name === name) ? clip(57) + ' 편집' : name;
  }
  async function saveFmf(t, title, opt = {}) {
    const y = window.YG, codec = y.mods.fmfc;
    if (!codec || typeof codec.write !== 'function' || typeof codec.check !== 'function')
      return {ok:false, why:'nocodec'};
    if (savingFmf && expiredFmf) { expiredFmf(); await Promise.resolve(); }
    if (savingFmf) return {ok:false, why:'busy'};
    savingFmf = true;
    let step = 'model';
    try {
      const json = JSON.stringify(t), copy = JSON.parse(json), slots = copy.slots;
      const roles = y.SC_ROLES, known = roles && Object.keys(roles).length;
      const validRole = (s,phase) => {
        const r = s[phase+'Role'];
        return typeof r === 'string' && /^n_\w+$/.test(r) && (!known || roleOptions(copy,s.key,phase).some(v => v.key === r));
      };
      if (!copy.form || !copy.mentality || !Array.isArray(slots) || slots.length !== 11 ||
          slots.some(s => !s?.key || !s.ipPos || !s.oopPos || !validRole(s,'ip') || !validRole(s,'oop')) ||
          ['key','ipPos','oopPos'].some(k => new Set(slots.map(s => s[k])).size !== 11))
        return {ok:false, why:'model', msg:'11명의 두 가지 위치와 역할, 성향을 확인해 주세요.'};
      step = 'nobase';
      if (ArrayBuffer.isView(opt) || Object.prototype.toString.call(opt) === '[object ArrayBuffer]')
        opt = {baseBytes:opt};
      const picked = Object.prototype.hasOwnProperty.call(opt,'baseBytes'), key = opt.key;
      let lib = opt.taclib || libOf(t);
      if (!picked && !lib?.files && typeof y.loadMod === 'function') {
        const r = await fmfWait(done => y.loadMod('taclib', () => done({ok:true})),
          () => ({ok:false, why:'nobase'}));
        if (!r.ok) return r;
        lib = y.mods.taclib;
      }
      const files = lib?.files || {};
      const base = picked ? fmfBytes(opt.baseBytes,true) : fmfBase(copy,files,key);
      if (!base) return {ok:false, why:'nobase', msg:'같은 모양의 원본 .fmf 파일을 골라 주세요.'};
      const name = fmfTitle(title,files);
      if (uncertainFmf.has(name))
        return {ok:false, why:'stale', msg:'이전 저장 결과가 불확실해요. 다른 이름을 써 주세요.'};
      step = 'write';
      const raw = await codec.write(copy,base,name);
      const data = Object.prototype.toString.call(raw) === '[object Uint8Array]' && fmfBytes(raw);
      if (!data) return {ok:false, why:'bytes', diffs:raw?.diffs || []};
      step = 'check';
      const chk = await codec.check(data.slice(),JSON.parse(json));
      if (chk?.ok !== true || !Array.isArray(chk.diffs) || chk.diffs.length)
        return {ok:false, why:'check', diffs:chk?.diffs || [], msg:chk?.msg || '전술이 달라서 저장하지 않았어요.'};
      step = 'send';
      return await fmfPost(name,data);
    } catch (e) {
      return {ok:false, why:step, msg:String(e?.message || ''), diffs:e?.diffs || []};
    } finally { savingFmf = false; }
  }
  api.saveFmf=saveFmf;
  Y.mods.tlx=api;
})(typeof window==='undefined'?globalThis:window);
