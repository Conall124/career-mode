// ---- State, storage, ratings and XP engine ----
const KEY = 'career-mode-v1';
const today = () => { const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
const uid = () => Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const daysBetween = (a,b) => Math.round((new Date(b)-new Date(a))/864e5);

function blankState(){
  return {
    v:1, created: today(), onboarded:false, name:'',
    startWeight: 93.5, alcoholFreeSince: null, calledUp:false,
    weights:[],   // {id,d,kg}
    logs:[],      // {id,d,stat,value, w?,r?}
    quests:{circ:0,logic:0,anal:0,test:0,prog:0,maths:0}, questLog:[], // {id,d,chain,step}
    grades:[],    // {id,d,module,grade,maths}
    matches:[],   // {id,d,opp,res,potm,cw,ca,plays,dec,pos:[]}
    plans:[],     // {id,name,kind,total,done,start,end,status,payout}
    fixtures:[],  // {id,d,label}
    honours:[],   // {id,d,type}
    events:[],    // XP feed {id,d,type,label,xp,src}
    badges:{},    // id -> date
    peak:{},      // sub-skill id -> highest tier reached (promotion XP paid once)
    seen:{ trophies:0 },
  };
}
let S = load();
function load(){
  try { const raw = localStorage.getItem(KEY); if(raw){ return Object.assign(blankState(), JSON.parse(raw)); } } catch(e){}
  return blankState();
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
if (navigator.storage && navigator.storage.persist) { try{ navigator.storage.persist(); }catch(e){} }

// ---------- rating maths ----------
function rate(v, thr, lower){
  // returns {rating, tier}
  const t = lower ? thr.map(x=>-x) : thr; const x = lower ? -v : v;
  let tier = 0; for (let i=0;i<6;i++) if (x >= t[i]-1e-9) tier = i+1;
  let r;
  if (tier===0){ const gap=Math.abs(t[1]-t[0]); const f=Math.max(0,1-(t[0]-x)/(gap*4)); r = 40+9*f; }
  else if (tier===6){ const gap=t[5]-t[4]; const f=Math.min(1,(x-t[5])/gap); r = 92+7*f; }
  else { const a=t[tier-1], b=t[tier]; const f=(x-a)/(b-a); const [lo,hi]=BANDS[tier]; r = lo+(hi-lo)*f; }
  return {rating: Math.round(Math.min(99,Math.max(40,r))), tier};
}
function rateTierFloat(tf){ // e.g. 3.5 -> halfway through band 3
  tf = Math.max(0,Math.min(6,tf)); const fl=Math.floor(tf); if (fl>=6) return 92;
  const [lo,hi]=BANDS[fl]; return Math.round(lo+(hi-lo)*(tf-fl));
}
function tierOfRating(r){ let t=0; BANDS.forEach((b,i)=>{ if(r>=b[0]) t=i; }); return t; }
const e1rm = (w,r) => r<=1 ? w : w*(1+r/30);

function bodyweightAt(st, upto){
  const ws = st.weights.filter(w=>!upto||w.d<=upto).sort((a,b)=>a.d<b.d?-1:1);
  return ws.length ? ws[ws.length-1].kg : null;
}

// compute everything as of a date (inclusive). upto=null means now.
function compute(st=S, upto=null){
  const inDate = x => !upto || x.d <= upto;
  const ref = upto || today();
  const bw = bodyweightAt(st, upto);
  const subs = {}; // id -> {rating,tier,value,display}
  for (const s of STATS){
    if (s.input==='derived') continue;
    let logs = st.logs.filter(l=>l.stat===s.id && inDate(l));
    if (!logs.length) { subs[s.id]=null; continue; }
    let value;
    if (s.mode==='best'){
      const recent = logs.filter(l=>daysBetween(l.d, ref) <= 365);
      const use = recent.length?recent:logs;
      if (s.input==='lift'){
        if (!bw) { subs[s.id]=null; continue; }
        const best = Math.max(...use.map(l=>e1rm(l.w,l.r)));
        value = best/bw;
        subs[s.id] = {...rate(value,s.thr,s.lower), value, best1rm:best};
        continue;
      }
      value = s.lower ? Math.min(...use.map(l=>l.value)) : Math.max(...use.map(l=>l.value));
    } else if (s.mode==='latest'){
      logs.sort((a,b)=>a.d<b.d?-1:1); value = logs[logs.length-1].value;
    } else if (s.mode==='avg7'){
      logs.sort((a,b)=>a.d<b.d?-1:1); const last=logs[logs.length-1].d;
      const wk = logs.filter(l=>daysBetween(l.d,last)<=6); value = wk.reduce((a,l)=>a+l.value,0)/wk.length;
    }
    subs[s.id] = {...rate(value,s.thr,s.lower), value};
  }
  // catching + IQ from last 5 games
  const games = st.matches.filter(inDate).sort((a,b)=>a.d<b.d?-1:1);
  const cGames = games.filter(g=>g.ca>=3).slice(-5);
  if (cGames.length){ const pct = 100*cGames.reduce((a,g)=>a+g.cw,0)/cGames.reduce((a,g)=>a+g.ca,0); subs.catch = {...rate(pct,STAT.catch.thr), value:pct}; }
  else subs.catch = null;
  let iq = null; const iGames = games.slice(-5);
  if (iGames.length){
    const p = iGames.reduce((a,g)=>a+(+g.plays||0),0)/iGames.length; const d = iGames.reduce((a,g)=>a+(+g.dec||0),0)/iGames.length;
    const rp = rate(p,IQ_PLAYS), rd = rate(d,IQ_DEC); const r = Math.round((rp.rating+rd.rating)/2);
    iq = {rating:r, tier:tierOfRating(r), plays:p, dec:d};
  }
  // knowledge
  const qDone = {}; for (const k in QUESTS) qDone[k] = st.questLog.filter(q=>q.chain===k && inDate(q)).length;
  for (const k of ['circ','logic','anal','test','prog']){ const n=Math.min(6,qDone[k]); subs['k_'+k] = {rating:BANDS[n][0], tier:n, value:n}; }
  const mg = st.grades.filter(g=>g.maths && inDate(g));
  const topicsR = BANDS[Math.min(6,qDone.maths)][0];
  let mathsR = topicsR, gradeR=null;
  if (mg.length){ const tf = mg.reduce((a,g)=>a+GRADE_TIER[g.grade],0)/mg.length; gradeR = rateTierFloat(tf); mathsR = Math.round((topicsR+gradeR)/2); }
  subs.k_maths = {rating:mathsR, tier:tierOfRating(mathsR), value:qDone.maths, gradeR, topicsR};

  // categories
  const cats = {};
  for (const c of CATS){
    const ids = c.id==='knw' ? KNW_SUBS.map(k=>'k_'+k.id) : STATS.filter(s=>s.cat===c.id).map(s=>s.id);
    const vals = ids.map(i=>subs[i]).filter(Boolean);
    const r = vals.length ? Math.round(vals.reduce((a,v)=>a+v.rating,0)/vals.length) : 40;
    cats[c.id] = {rating:r, tier:tierOfRating(r), tested:vals.length, of:ids.length};
  }
  const overall = Math.round(CATS.reduce((a,c)=>a+cats[c.id].rating,0)/CATS.length);

  // positions
  const comp = {str:cats.str.rating, ath:cats.ath.rating, skl:cats.skl.rating, speed:subs.speed?.rating??null, catch:subs.catch?.rating??null, iq:iq?.rating??null};
  const exp = positionExperience(st, upto);
  const positions = POSITIONS.map(p=>{
    const f = POS_FORMULA[p.key]; let sw=0, sum=0;
    for (const k in f){ const v = comp[k] ?? 40; sum += v*f[k]; sw += f[k]; }
    const base = Math.round(sum/sw); const games = exp[p.n]||0;
    let bonus = 0; for (const [g,b] of EXP_BONUS) if (games>=g){ bonus=b; break; }
    return {...p, base, bonus, total:Math.min(99,base+bonus), games};
  });
  const best = positions.reduce((a,p)=>p.total>a.total?p:a, positions[0]);
  return {subs, cats, overall, iq, positions, best, bw, comp};
}

function positionExperience(st, upto){
  const exp = {};
  for (const g of st.matches){
    if (upto && g.d>upto) continue;
    const w = g.potm ? 2 : 1; const credit = {};
    for (const n of (g.pos||[])){
      const p = POSITIONS.find(x=>x.n===+n); if(!p) continue;
      credit[p.n] = Math.max(credit[p.n]||0, w);
      for (const q of POSITIONS) if (q.line===p.line && q.n!==p.n) credit[q.n] = Math.max(credit[q.n]||0, w/2);
    }
    for (const n in credit) exp[n] = (exp[n]||0) + credit[n];
  }
  return exp;
}

// ---------- XP + level ----------
const totalXP = () => S.events.reduce((a,e)=>a+e.xp,0);
function levelInfo(xp=totalXP()){
  let L = Math.min(MAX_LEVEL, Math.floor(Math.sqrt(xp/150))+1);
  const cur = XP_FOR_LEVEL(L), next = L>=MAX_LEVEL ? cur : XP_FOR_LEVEL(L+1);
  return {level:L, xp, into:xp-cur, need:next-cur, pct: L>=MAX_LEVEL?1:(xp-cur)/(next-cur), next};
}
function addEvent(type,label,xp,src,d=today()){
  const e = {id:uid(), d, type, label, xp, src}; S.events.push(e); pending.push(e); return e;
}
let pending = []; // freshly earned events, shown as a reveal toast

function subName(id){ if (id.startsWith('k_')) return KNW_SUBS.find(k=>'k_'+k.id===id).name; return STAT[id].name; }
function subLadder(id){ return id.startsWith('k_') ? ENG_TIERS : HURL_TIERS; }

// Award promotions (paid once per tier, ever) and badges. Call after any change.
function settle(){
  const c = compute();
  const all = {...c.subs};
  for (const id in all){
    const s = all[id]; if (!s) continue;
    const prev = S.peak[id] ?? 0;
    if (S.peak[id]===undefined) S.peak[id] = 0;
    if (s.tier > prev){
      S.peak[id] = s.tier;
      addEvent('promo', `${subName(id)} → ${subLadder(id)[s.tier]}`, 250*s.tier, id);
    }
  }
  // badges
  const bw = c.bw; const latestW = bw;
  const award = (id) => { if (S.badges[id]) return; const b = BADGES.find(x=>x.id===id); S.badges[id]=today(); addEvent('badge', b.label, b.xp, 'badge:'+id); };
  if (latestW && latestW < 80) award('seventies');
  if (latestW && S.startWeight - latestW >= 15) award('fifteen');
  if (S.alcoholFreeSince){ const n = daysBetween(S.alcoholFreeSince, today()); if(n>=30)award('af30'); if(n>=60)award('af60'); if(n>=90)award('af90'); }
  save();
  return c;
}

// ---------- actions ----------
function bestFor(statId, st=S){
  const s = STAT[statId]; const logs = st.logs.filter(l=>l.stat===statId); if(!logs.length) return null;
  if (s.input==='lift') return Math.max(...logs.map(l=>e1rm(l.w,l.r)));
  return s.lower ? Math.min(...logs.map(l=>l.value)) : Math.max(...logs.map(l=>l.value));
}
function logResult(statId, data, d=today(), quiet=false){
  const s = STAT[statId]; const prevBest = bestFor(statId);
  const entry = {id:uid(), d, stat:statId, ...data};
  if (s.input==='lift') entry.value = e1rm(data.w, data.r);
  S.logs.push(entry);
  if (!quiet && prevBest!==null && s.mode==='best'){
    const v = entry.value; const better = s.lower ? v < prevBest-1e-9 : v > prevBest+1e-9;
    if (better) addEvent('pr', `PR: ${s.name} ${fmtStat(statId, s.input==='lift'?v:v, true)}`, 100, entry.id, d);
  }
  return entry;
}
function logWeight(kg, d=today()){ S.weights.push({id:uid(), d, kg}); }
function completeQuest(chain, d=today()){
  if (S.questLog.filter(q=>q.chain===chain).length>=6) return;
  const step = S.questLog.filter(q=>q.chain===chain).length;
  const q = {id:uid(), d, chain, step}; S.questLog.push(q);
  addEvent('quest', `Quest: ${QUESTS[chain].steps[step]}`, 150, q.id, d);
}
function undoQuest(chain){
  const qs = S.questLog.filter(q=>q.chain===chain); if(!qs.length) return;
  const last = qs[qs.length-1]; S.questLog = S.questLog.filter(q=>q!==last); S.events = S.events.filter(e=>e.src!==last.id);
}
function logGrade(module, grade, maths, d=today()){
  const g = {id:uid(), d, module, grade, maths}; S.grades.push(g);
  if (GRADE_XP[grade]) addEvent('college', `${grade} in ${module}`, GRADE_XP[grade], g.id, d);
}
function logMatch(m){
  const g = {id:uid(), ...m}; S.matches.push(g);
  const vs = m.opp ? ` v ${m.opp}` : '';
  addEvent('match', `${m.res==='W'?'Won':m.res==='D'?'Drew':'Lost'}${vs}`, 50 + (m.res==='W'?100:0), g.id, m.d);
  if (m.potm) addEvent('match', `Player of the match${vs}`, 300, g.id, m.d);
}
function logHonour(type, d=today()){
  const h = HONOURS.find(x=>x.id===type); const r = {id:uid(), d, type}; S.honours.push(r);
  addEvent('honour', h.label, h.xp, r.id, d);
  if (type==='callup') S.calledUp = true;
}
function finishPlan(id){
  const p = S.plans.find(x=>x.id===id); if(!p||p.status==='done') return;
  const pct = p.total ? p.done/p.total : 0; const xp = pct>=.9 ? 2000 : pct>=.75 ? 1000 : 0;
  p.status='done'; p.payout=xp; p.finished=today();
  addEvent('plan', `Plan finished: ${p.name} (${Math.round(pct*100)}%)`, xp, p.id);
}
function deleteEntry(kind, id){
  S[kind] = S[kind].filter(x=>x.id!==id);
  S.events = S.events.filter(e=>e.src!==id);
  if (kind==='honours') S.calledUp = S.honours.some(h=>h.type==='callup');
}

// ---------- formatting ----------
function fmtTime(sec){ sec=Math.round(sec); return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); }
function parseTime(str){ const m = String(str).trim().match(/^(\d+):(\d{1,2})$/); if(m) return +m[1]*60 + +m[2]; const n=parseFloat(str); return isNaN(n)?null:n; }
function fmtStat(id, v, raw){
  const s = STAT[id];
  if (s.input==='lift') return raw ? `${Math.round(v)}kg e1RM` : `${v.toFixed(2)}× BW`;
  if (s.input==='time') return fmtTime(v);
  if (id==='catch') return Math.round(v)+'%';
  const dp = s.step && s.step<1 ? (s.step<0.1?2:1) : 0;
  return (+v).toFixed(dp)+(s.unit && !s.unit.startsWith('/')?' '+s.unit:s.unit||'');
}
function nextTarget(id, sub, bw){
  const s = STAT[id]; if (!s || !sub || sub.tier>=6) return null;
  const goal = s.thr[sub.tier];
  if (s.input==='lift'){ if(!bw) return null; const need = goal*bw - sub.best1rm; return `+${Math.max(1,Math.ceil(need))}kg e1RM → ${HURL_TIERS[sub.tier+1]}`; }
  if (s.input==='time') return `${fmtTime(goal)} → ${HURL_TIERS[sub.tier+1]}`;
  return `${fmtStat(id,goal)} → ${HURL_TIERS[sub.tier+1]}`;
}

// ---------- export / Claude ----------
function summaryText(){
  const c = compute(); const L = levelInfo();
  const lines = [`CAREER MODE: player report (${today()})`, `${S.name||'Player'} · Level ${L.level} (${L.xp.toLocaleString()} XP) · Overall ${c.overall} (${HURL_TIERS[tierOfRating(c.overall)]})`, ''];
  for (const cat of CATS){
    const r = c.cats[cat.id]; const lad = cat.eng?ENG_TIERS:HURL_TIERS;
    lines.push(`${cat.name}: ${r.rating} (${lad[r.tier]})`);
    if (cat.id==='knw') KNW_SUBS.forEach(k=>{ const s=c.subs['k_'+k.id]; lines.push(`  - ${k.name}: ${s.rating} (${ENG_TIERS[s.tier]})`); });
    else STATS.filter(s=>s.cat===cat.id).forEach(s=>{ const v=c.subs[s.id]; lines.push(`  - ${s.name}: ${v?`${fmtStat(s.id,v.value)} → ${v.rating}`:'untested'}`); });
  }
  lines.push('', `Bodyweight: ${c.bw??'-'}kg (start ${S.startWeight}kg)`);
  if (c.iq) lines.push(`Hurling IQ: ${c.iq.rating}`);
  lines.push(`Best position: #${c.best.n} ${c.best.name} ${c.best.total}`);
  if (S.alcoholFreeSince) lines.push(`Alcohol-free: ${daysBetween(S.alcoholFreeSince,today())} days`);
  const active = S.plans.filter(p=>p.status!=='done'); if (active.length) lines.push('Active plans: '+active.map(p=>`${p.name} ${p.done}/${p.total}`).join(', '));
  lines.push('', 'Recent XP:'); S.events.slice(-8).reverse().forEach(e=>lines.push(`  ${e.d} ${e.label} +${e.xp}`));
  return lines.join('\n');
}
