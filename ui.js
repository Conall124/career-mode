// ---- UI: rendering, pages, sheets ----
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtD = d => { const x=new Date(d+'T12:00'); return x.toLocaleDateString('en-IE',{day:'numeric',month:'short'}); };
const fmtDY = d => { const x=new Date(d+'T12:00'); return x.toLocaleDateString('en-IE',{day:'numeric',month:'short',year:'numeric'}); };
const ladderFor = catId => CAT[catId].eng ? ENG_TIERS : HURL_TIERS;
let ui = { progTab:'results', statsCat:'all', ob:null, obStep:0 };

function route(){ return (location.hash||'#home').slice(1); }
function go(h){ if (location.hash==='#'+h) render(); else location.hash = h; window.scrollTo(0,0); }
window.addEventListener('hashchange', ()=>{ render(); window.scrollTo(0,0); });

function render(){
  document.body.classList.toggle('carlow', !!S.calledUp);
  const r = route();
  if (!S.onboarded) { $('#app').innerHTML = onboarding(); return; }
  const c = compute();
  let html;
  if (r.startsWith('cat-')) html = catPage(r.slice(4), c);
  else if (r==='programme') html = programmePage(c);
  else if (r==='trophies') { html = trophiesPage(c); S.seen.trophies = trophyCount(); save(); }
  else if (r==='plans') html = plansPage(c);
  else if (r==='stats') html = statsPage(c);
  else html = homePage(c);
  $('#app').innerHTML = (r==='home'||r===''||!(r.startsWith('cat-')||['programme','trophies','plans','stats'].includes(r))) ? html : `<div class="page">${html}</div>`;
  if (r==='stats') drawCharts(c);
}

// ---------- top bar ----------
function topbar(c){
  const L = levelInfo(); const t = tierOfRating(c.overall);
  return `<header class="topbar"><div class="tb-row">
    <div class="lvl disp"><small>LEVEL</small><b>${L.level}</b></div>
    <div class="xpwrap"><div class="xpline"><span class="disp">${L.level>=MAX_LEVEL?'MAX LEVEL':'Level '+(L.level+1)+' in '+(L.need-L.into).toLocaleString()+' XP'}</span><span class="num">${L.xp.toLocaleString()} XP</span></div>
      <div class="xpbar" role="progressbar" aria-valuenow="${Math.round(L.pct*100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(2,L.pct*100)}%"></i></div></div>
    <div class="ovr disp" title="Overall"><b>${c.overall}</b><small>${HURL_TIERS[t]}</small></div>
  </div></header>`;
}

// ---------- the human ----------
function humanSVG(c){
  const s = tierOfRating(c.overall);
  const cx=170, sh=40+s*3, wa=36-s*1.8, arm=8.5+s*1.2, thigh=14+s*1.4, calf=9.5+s*.8, neck=8+s*.8, belly=Math.max(0,3-s)*3.5;
  const skin='#e9b892', skinD='#cf9672';
  const jer = S.calledUp ? '#00843d' : '#1a4fb4', jerD = S.calledUp ? '#00602c' : '#123a87';
  const hoop = S.calledUp ? '#f2c300' : '#ffffff', hoop2 = S.calledUp ? '#c8102e' : '#ffffff';
  const hx = cx+sh+12, hy=214, lx = cx-sh-12;
  const kneeX = wa*.58, legTop=226, knee=286, ankle=350;
  const torso = `M ${cx-neck-3} 84 Q ${cx-sh+6} 84 ${cx-sh} 99 L ${cx-sh+7} 126 Q ${cx-wa-4-belly} 156 ${cx-wa} 188 L ${cx+wa} 188 Q ${cx+wa+4+belly} 156 ${cx+sh-7} 126 L ${cx+sh} 99 Q ${cx+sh-6} 84 ${cx+neck+3} 84 Z`;
  const R = id => c.cats[id].rating; const op = id => (0.12 + 0.72*(R(id)-40)/59).toFixed(2);
  const absLines = s>=3 ? `<g stroke="${jerD}" stroke-width="2" stroke-linecap="round" opacity="${(0.25+0.12*(s-3)).toFixed(2)}" fill="none">
      <path d="M ${cx} 142 V 184"/><path d="M ${cx-wa+9} 152 Q ${cx-6} 155 ${cx-2} 152 M ${cx+2} 152 Q ${cx+6} 155 ${cx+wa-9} 152"/>
      <path d="M ${cx-wa+8} 167 Q ${cx-6} 170 ${cx-2} 167 M ${cx+2} 167 Q ${cx+6} 170 ${cx+wa-8} 167"/></g>` : '';
  const pecs = s>=4 ? `<path d="M ${cx-sh+12} 118 Q ${cx-10} 128 ${cx-3} 116 M ${cx+3} 116 Q ${cx+10} 128 ${cx+sh-12} 118" stroke="${jerD}" stroke-width="2" fill="none" opacity=".35"/>` : '';
  const tag = (id, x, y, px, py, side) => {
    const cat = CAT[id]; const bx = side==='l' ? x : x-62;
    return `<g class="tagbox" data-a="cat" data-id="${id}">
      <line x1="${side==='l'?bx+62:bx}" y1="${y+17}" x2="${px}" y2="${py}" stroke="rgba(255,255,255,.45)" stroke-width="1.5" stroke-dasharray="3 3"/>
      <rect x="${bx}" y="${y}" width="62" height="34" rx="9" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.5)"/>
      <text x="${bx+8}" y="${y+14}" fill="#fff" font-size="10" font-family="Oswald,Arial Narrow,sans-serif" opacity=".85">${cat.short}</text>
      <text x="${bx+54}" y="${y+27}" fill="#fff" font-size="20" text-anchor="end" font-family="Oswald,Arial Narrow,sans-serif" font-weight="600">${R(id)}</text></g>`;
  };
  return `<svg class="human" viewBox="0 0 340 372" aria-label="Your body: tap a part to open a category">
    <defs>
      <clipPath id="tc"><path d="${torso}"/></clipPath>
      <radialGradient id="gl"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#bfe6ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="flood" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="${cx}" cy="362" rx="110" ry="12" fill="rgba(0,0,0,.35)"/>
    <ellipse cx="${cx}" cy="250" rx="150" ry="140" fill="url(#flood)"/>
    <!-- hurley -->
    <g transform="rotate(-14 ${hx} ${hy})">
      <rect x="${hx-4}" y="${hy-52}" width="8" height="140" rx="4" fill="#d9b47a" stroke="#a97c3f" stroke-width="1"/>
      <rect x="${hx-4.5}" y="${hy-52}" width="9" height="26" rx="4" fill="#222"/>
      <path d="M ${hx-5} ${hy+84} Q ${hx-8} ${hy+120} ${hx+10} ${hy+128} Q ${hx+30} ${hy+132} ${hx+26} ${hy+108} Q ${hx+16} ${hy+92} ${hx+4} ${hy+84} Z" fill="#e0bf86" stroke="#a97c3f" stroke-width="1.2"/>
      <rect x="${hx+1}" y="${hy+104}" width="22" height="5" rx="2" transform="rotate(20 ${hx+12} ${hy+106})" fill="#9aa3ad"/>
    </g>
    <!-- arms -->
    <g stroke-linecap="round" fill="none">
      <path d="M ${cx-sh+3} 104 L ${lx+3} 160 L ${lx} ${hy-4}" stroke="${skin}" stroke-width="${arm*2}" stroke-linejoin="round"/>
      <path d="M ${cx+sh-3} 104 L ${hx-3} 160 L ${hx} ${hy-4}" stroke="${skin}" stroke-width="${arm*2}" stroke-linejoin="round"/>
      <path d="M ${cx-sh+3} 102 L ${cx-sh-3} 128" stroke="${jer}" stroke-width="${arm*2+7}"/>
      <path d="M ${cx+sh-3} 102 L ${cx+sh+3} 128" stroke="${jer}" stroke-width="${arm*2+7}"/>
    </g>
    <!-- legs -->
    <g stroke-linecap="round" fill="none">
      <path d="M ${cx-kneeX} ${legTop} L ${cx-kneeX-2} ${knee}" stroke="${skin}" stroke-width="${thigh*2}"/>
      <path d="M ${cx+kneeX} ${legTop} L ${cx+kneeX+2} ${knee}" stroke="${skin}" stroke-width="${thigh*2}"/>
      <path d="M ${cx-kneeX-2} ${knee+2} L ${cx-kneeX-2} ${ankle}" stroke="${jer}" stroke-width="${calf*2}"/>
      <path d="M ${cx+kneeX+2} ${knee+2} L ${cx+kneeX+2} ${ankle}" stroke="${jer}" stroke-width="${calf*2}"/>
      <path d="M ${cx-kneeX-2} ${knee+16} L ${cx-kneeX-2} ${knee+24}" stroke="${hoop}" stroke-width="${calf*2}" stroke-linecap="butt"/>
      <path d="M ${cx+kneeX+2} ${knee+16} L ${cx+kneeX+2} ${knee+24}" stroke="${hoop}" stroke-width="${calf*2}" stroke-linecap="butt"/>
    </g>
    <ellipse cx="${cx-kneeX-6}" cy="${ankle+8}" rx="${calf+6}" ry="7" fill="#151a22"/>
    <ellipse cx="${cx+kneeX+6}" cy="${ankle+8}" rx="${calf+6}" ry="7" fill="#151a22"/>
    <!-- shorts -->
    <path d="M ${cx-wa-2} 184 L ${cx+wa+2} 184 L ${cx+wa+thigh*.55+4} 238 L ${cx+3} 238 L ${cx} 216 L ${cx-3} 238 L ${cx-wa-thigh*.55-4} 238 Z" fill="#f4f6fa" stroke="#c9d1de"/>
    <!-- torso -->
    <path d="${torso}" fill="${jer}"/>
    <g clip-path="url(#tc)"><rect x="0" y="118" width="340" height="13" fill="${hoop}"/>${S.calledUp?`<rect x="0" y="131" width="340" height="6" fill="${hoop2}"/>`:''}</g>
    ${pecs}${absLines}
    <circle cx="${cx-16}" cy="104" r="5" fill="${hoop}" opacity=".9"/>
    <!-- neck + head -->
    <rect x="${cx-neck}" y="66" width="${neck*2}" height="22" rx="5" fill="${skinD}"/>
    <ellipse cx="${cx}" cy="50" rx="19" ry="21" fill="${skin}"/>
    <path d="M ${cx-24} 52 Q ${cx-25} 22 ${cx} 21 Q ${cx+25} 22 ${cx+24} 52 L ${cx+20} 54 Q ${cx} 40 ${cx-20} 54 Z" fill="${jer}" stroke="${jerD}"/>
    <g stroke="#dfe5ee" stroke-width="2" fill="none" stroke-linecap="round">
      <path d="M ${cx-18} 50 Q ${cx} 47 ${cx+18} 50"/><path d="M ${cx-17} 60 Q ${cx} 58 ${cx+17} 60"/><path d="M ${cx-14} 69 Q ${cx} 72 ${cx+14} 69"/>
      <path d="M ${cx-6} 49 V 72 M ${cx+6} 49 V 72 M ${cx-14} 50 V 68 M ${cx+14} 50 V 68"/>
    </g>
    <!-- hands -->
    <circle cx="${lx}" cy="${hy}" r="${arm*.95}" fill="${skin}"/>
    <circle cx="${hx}" cy="${hy}" r="${arm*.95}" fill="${skin}"/>
    <!-- heart -->
    <path d="M ${cx+18} 117 c -6 -7 -15 -2 -10 6 l 10 9 l 10 -9 c 5 -8 -4 -13 -10 -6 z" fill="#ff4d5e" stroke="#fff" stroke-width="1.5"/>

    <!-- tap zones with rating glow -->
    <g class="zone" data-a="cat" data-id="knw"><circle class="glow pulse" cx="${cx}" cy="48" r="34" fill="url(#gl)" opacity="${op('knw')}"/><circle cx="${cx}" cy="48" r="30" fill="transparent"/></g>
    <g class="zone" data-a="cat" data-id="hlt"><circle class="glow pulse" cx="${cx+18}" cy="121" r="22" fill="url(#gl)" opacity="${op('hlt')}"/><circle cx="${cx+18}" cy="121" r="18" fill="transparent"/></g>
    <g class="zone" data-a="cat" data-id="str"><ellipse class="glow pulse" cx="${cx}" cy="163" rx="${wa+10}" ry="30" fill="url(#gl)" opacity="${op('str')}"/><rect x="${cx-wa}" y="140" width="${wa*2}" height="46" fill="transparent"/></g>
    <g class="zone" data-a="cat" data-id="skl"><circle class="glow pulse" cx="${lx}" cy="${hy}" r="24" fill="url(#gl)" opacity="${op('skl')}"/><circle class="glow pulse" cx="${hx}" cy="${hy}" r="24" fill="url(#gl)" opacity="${op('skl')}"/><circle cx="${lx}" cy="${hy}" r="22" fill="transparent"/><circle cx="${hx}" cy="${hy}" r="22" fill="transparent"/></g>
    <g class="zone" data-a="cat" data-id="ath"><ellipse class="glow pulse" cx="${cx}" cy="292" rx="${kneeX+thigh+14}" ry="70" fill="url(#gl)" opacity="${op('ath')*0.8}"/><rect x="${cx-kneeX-thigh}" y="236" width="${(kneeX+thigh)*2}" height="126" fill="transparent"/></g>

    ${tag('knw', 4, 26, cx-26, 44, 'l')}
    ${tag('str', 4, 146, cx-wa-6, 163, 'l')}
    ${tag('ath', 4, 280, cx-kneeX-thigh, 300, 'l')}
    ${tag('hlt', 336, 96, cx+30, 121, 'r')}
    ${tag('skl', 336, 252, hx+8, hy+18, 'r')}
  </svg>`;
}

// ---------- home props ----------
function nextFixture(){
  const t = today();
  const items = [...S.fixtures.map(f=>({d:f.d,label:f.label})), ...S.plans.filter(p=>p.status!=='done'&&p.end).map(p=>({d:p.end,label:p.name+' ends'}))].filter(f=>f.d>=t).sort((a,b)=>a.d<b.d?-1:1);
  return items[0]||null;
}
function programmeSVG(){
  const f = nextFixture(); const dt = f ? new Date(f.d+'T12:00') : null;
  return `<svg viewBox="0 0 90 70" aria-hidden="true">
    <rect x="18" y="3" width="54" height="64" rx="3" fill="#fff" transform="rotate(-4 45 35)"/>
    <g transform="rotate(-4 45 35)"><rect x="18" y="3" width="54" height="18" rx="3" fill="${S.calledUp?'#00843d':'#1a4fb4'}"/>
    <text x="45" y="15" text-anchor="middle" font-size="7.5" fill="#fff" font-family="Oswald,sans-serif" font-weight="600">PROGRAMME</text>
    <text x="45" y="40" text-anchor="middle" font-size="16" fill="#0d1a33" font-family="Oswald,sans-serif" font-weight="600">${dt?dt.getDate():'–'}</text>
    <text x="45" y="52" text-anchor="middle" font-size="8" fill="#0d1a33" font-family="Oswald,sans-serif">${dt?dt.toLocaleDateString('en-IE',{month:'short'}).toUpperCase():'NO FIXTURE'}</text>
    <circle cx="45" cy="60" r="3" fill="#e1e5ec"/></g></svg>`;
}
function trophySVG(n, shine, small){
  const g = '#f4c542', gd = '#c9961d';
  return `<svg viewBox="0 0 90 70" aria-hidden="true" class="${shine?'shine':''}">
    <path d="M30 8 H60 V24 Q60 42 45 44 Q30 42 30 24 Z" fill="${g}" stroke="${gd}"/>
    <path d="M30 13 Q18 13 20 24 Q22 32 32 32" fill="none" stroke="${gd}" stroke-width="3"/>
    <path d="M60 13 Q72 13 70 24 Q68 32 58 32" fill="none" stroke="${gd}" stroke-width="3"/>
    <rect x="41" y="44" width="8" height="8" fill="${gd}"/><rect x="32" y="52" width="26" height="9" rx="2" fill="#5b3b1d"/>
    <path d="M37 12 Q36 24 40 32" stroke="#fff6cf" stroke-width="2.5" fill="none" opacity=".8"/>
    ${small?'':`<circle cx="68" cy="10" r="9" fill="#fff"/><text x="68" y="14" text-anchor="middle" font-size="11" font-family="Oswald,sans-serif" font-weight="600" fill="#0d1a33">${n}</text>`}
  </svg>`;
}
function barbellSVG(pct){
  const plates = pct==null ? 0 : Math.round(pct*4);
  const sizes=[26,22,18,14]; let L='', R='';
  for (let i=0;i<plates;i++){ const h=sizes[i]; const xL=30-i*6, xR=56+i*6; L+=`<rect x="${xL}" y="${35-h}" width="5" height="${h*2}" rx="1.5" fill="${i%2?'#e6ebf3':'#ff5d5d'}" stroke="#222" stroke-width=".6"/>`; R+=`<rect x="${xR}" y="${35-h}" width="5" height="${h*2}" rx="1.5" fill="${i%2?'#e6ebf3':'#ff5d5d'}" stroke="#222" stroke-width=".6"/>`; }
  return `<svg viewBox="0 0 90 70" aria-hidden="true">
    <rect x="4" y="33" width="82" height="4" rx="2" fill="#cfd6e0"/>
    <rect x="34" y="31" width="4" height="8" fill="#8f99a8"/><rect x="52" y="31" width="4" height="8" fill="#8f99a8"/>${L}${R}</svg>`;
}
function activePlan(){ return S.plans.filter(p=>p.status!=='done').sort((a,b)=>(b.start||'')<(a.start||'')?-1:1)[0]||null; }
function trophyCount(){ return S.honours.length + Object.keys(S.badges).length + S.grades.filter(g=>g.grade==='A1'||g.grade==='A2').length + S.plans.filter(p=>p.status==='done'&&p.payout>0).length; }

function homePage(c){
  const s = tierOfRating(c.overall); const ap = activePlan(); const pct = ap&&ap.total ? Math.min(1,ap.done/ap.total) : null;
  const tc = trophyCount(); const f = nextFixture();
  return topbar(c) + `<main class="home">
    <div class="stage">${humanSVG(c)}</div>
    <div class="stagename disp">${esc(S.name||'Player')} · physique stage ${s+1}/7 · ${HURL_TIERS[s]}</div>
    <div class="props">
      <button class="prop" data-a="go" data-id="programme" aria-label="Matchday programme">${programmeSVG()}<span>Programme${f?'<br><small>'+esc(f.label)+'</small>':''}</span></button>
      <button class="prop" data-a="go" data-id="trophies" aria-label="Trophy cabinet">${trophySVG(tc, tc>(S.seen.trophies||0))}<span>Trophies</span></button>
      <button class="prop" data-a="go" data-id="plans" aria-label="Plans">${barbellSVG(pct)}<span>${ap?esc(ap.name)+' · '+Math.round(pct*100)+'%':'Plans'}</span></button>
    </div>
    <button class="statsbtn disp" data-a="go" data-id="stats">STATS ›</button>
  </main>`;
}

// ---------- page chrome ----------
function phead(title, sub, extra=''){
  return `<header class="phead" style="padding-top:calc(var(--safe-t) + 14px)"><button class="back" data-a="go" data-id="home">‹ Home</button>
    <h1 class="ptitle disp">${title}</h1>${sub?`<div class="psub">${sub}</div>`:''}${extra}</header>`;
}

// ---------- category pages ----------
function subCard(id, c){
  const s = STAT[id]; const v = c.subs[id];
  const logs = (id==='catch') ? [] : S.logs.filter(l=>l.stat===id).sort((a,b)=>a.d<b.d?1:-1).slice(0,5);
  const t = v ? nextTarget(id, v, c.bw) : null;
  let valTxt = v ? fmtStat(id, v.value) : 'Untested';
  if (v && s.input==='lift') valTxt += ` · ${Math.round(v.best1rm)}kg e1RM`;
  if (id==='bf' && v) valTxt += ' (7-day avg)';
  return `<div class="card">
    <div class="sub"><span class="nm">${s.name}</span>
      <div class="rt">${v?`<span class="rtnum num">${v.rating}</span><span class="chip">${HURL_TIERS[v.tier]}</span>`:`<span class="rtnum num" style="color:#b8c1d1">–</span><span class="chip dim">Untested</span>`}</div>
      <span class="val">${valTxt}</span></div>
    ${v?`<div class="meter"><i style="width:${(v.rating-40)/59*100}%"></i></div>`:''}
    ${t?`<div class="target">Next: ${t}</div>`:''}
    <div class="btns">${id==='catch' ? `<button class="btn small" data-a="match">Post-match report</button>` : `<button class="btn small" data-a="log" data-id="${id}">Log result</button>`}
      <button class="btn small ghost" data-a="info" data-id="${id}">How to test</button></div>
    ${logs.length?`<div class="hist">${logs.map(l=>`<div><span>${fmtD(l.d)} · ${s.input==='lift'?`${l.w}kg × ${l.r}`:fmtStat(id,l.value)}</span><button class="x" data-a="del" data-k="logs" data-id="${l.id}" aria-label="Delete">×</button></div>`).join('')}</div>`:''}
  </div>`;
}
function catHeader(id, c, sub){
  const r = c.cats[id]; const lad = ladderFor(id);
  const next = r.tier<6 ? BANDS[r.tier+1][0] : null;
  return phead(`${CAT[id].name}`, sub, `<div class="bigrate"><b class="num">${r.rating}</b><span class="disp">${lad[r.tier]}${next?` · ${next-r.rating} to ${lad[r.tier+1]}`:''}</span></div>`);
}
function catPage(id, c){
  if (!CAT[id]) return homePage(c);
  if (id==='knw') return knowledgePage(c);
  let body = '';
  if (id==='str' || id==='hlt'){
    const ws = S.weights.slice().sort((a,b)=>a.d<b.d?1:-1).slice(0,5);
    body += `<div class="card"><div class="row"><div class="grow"><h3 class="disp">Bodyweight</h3><div class="val">${c.bw?c.bw+'kg':'Not logged'}${id==='str'?' · lifts are rated against this':` · start ${S.startWeight}kg${c.bw?` · ${(S.startWeight-c.bw).toFixed(1)}kg down`:''}`}</div></div>
      <button class="btn small" data-a="weight">Log weight</button></div>
      ${ws.length?`<div class="hist">${ws.map(w=>`<div><span>${fmtD(w.d)} · ${w.kg}kg</span><button class="x" data-a="del" data-k="weights" data-id="${w.id}" aria-label="Delete">×</button></div>`).join('')}</div>`:''}</div>`;
  }
  body += STATS.filter(s=>s.cat===id).map(s=>subCard(s.id,c)).join('');
  if (id==='hlt'){
    const af = S.alcoholFreeSince ? daysBetween(S.alcoholFreeSince,today()) : null;
    body += `<div class="card"><h3 class="disp">Milestones</h3>
      <div class="val" style="margin-bottom:6px">${af!==null?`Alcohol-free: <b>${af} days</b> (since ${fmtDY(S.alcoholFreeSince)})`:'Alcohol-free streak not set'}</div>
      ${BADGES.map(b=>`<div class="res"><span class="ty ${S.badges[b.id]?'badge':''}">${S.badges[b.id]?'WON':'—'}</span><span><span class="lb">${b.label}</span><br><span class="dt">${b.desc}</span></span><span class="xp num">${b.xp}</span></div>`).join('')}
      <div class="btns"><button class="btn small ghost" data-a="settings">Streak settings</button>${S.badges.abs?'':`<button class="btn small" data-a="abs">Claim: visible abs</button>`}</div></div>`;
  }
  const subtitle = {str:'Abs · bench, squat, trap bar, chin-ups', ath:'Legs · speed, engine, power', skl:'Hands · striking, pick-ups, accuracy, catching', hlt:'Heart · body fat, VO2 max, resting HR'}[id];
  return catHeader(id, c, subtitle) + `<div class="wrap">${body}</div>`;
}
function knowledgePage(c){
  let body = '';
  for (const k of KNW_SUBS){
    const v = c.subs['k_'+k.id]; const done = S.questLog.filter(q=>q.chain===k.id).length; const chain = QUESTS[k.id];
    const extra = k.id==='maths' ? `<div class="val" style="margin:4px 0 8px">Topics ${v.topicsR} · Module grades ${v.gradeR??'none yet'} → average</div>` : '';
    body += `<div class="card"><div class="sub"><span class="nm">${k.name}</span>
      <div class="rt"><span class="rtnum num">${v.rating}</span><span class="chip">${ENG_TIERS[v.tier]}</span></div>
      <span class="val">${k.id==='maths'?'Topics mastered + module grades':done+'/6 quests'}</span></div>${extra}
      <div style="margin-top:8px">${chain.steps.map((st,i)=>`<div class="quest ${i<done?'done':i===done?'next':''}"><span class="qdot">${i<done?'✓':i+1}</span><span><span>${st}</span><br><span class="ql">${ENG_TIERS[i+1]}</span></span></div>`).join('')}</div>
      <div class="btns">${done<6?`<button class="btn small" data-a="quest" data-id="${k.id}">Complete: ${esc(chain.steps[done])}</button>`:''}${done?`<button class="btn small ghost" data-a="unquest" data-id="${k.id}">Undo last</button>`:''}</div></div>`;
  }
  const gs = S.grades.slice().sort((a,b)=>a.d<b.d?1:-1);
  body += `<div class="card"><div class="row"><h3 class="disp grow">Module results</h3><button class="btn small" data-a="grade">Log result</button></div>
    ${gs.length?gs.map(g=>`<div class="res"><span class="ty college">${g.grade}</span><span><span class="lb">${esc(g.module)}</span><br><span class="dt">${fmtDY(g.d)}${g.maths?' · maths':''}</span></span><span class="row"><span class="xp num">+${GRADE_XP[g.grade]}</span><button class="x" data-a="del" data-k="grades" data-id="${g.id}" aria-label="Delete">×</button></span></div>`).join(''):'<div class="empty">No results yet. A1 = 2,500 XP.</div>'}</div>`;
  return catHeader('knw', c, 'Head · Electronic & Computer Engineering') + `<div class="wrap">${body}</div>`;
}

// ---------- programme ----------
const TYLBL = {promo:'PROMO',pr:'PR',match:'MATCH',college:'COLLEGE',honour:'HONOUR',badge:'BADGE',plan:'PLAN',quest:'QUEST'};
function programmePage(c){
  const tabs = [['results','Results'],['fixtures','Fixtures'],['team','Team sheet']];
  let body = '';
  if (ui.progTab==='results'){
    const ev = S.events.slice().sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
    body = `<div class="card"><div class="btns" style="margin:0 0 6px"><button class="btn" data-a="match">+ Post-match report</button><button class="btn ghost" data-a="honour">+ Honour</button></div>
      ${ev.length?ev.slice(0,80).map(e=>`<div class="res"><span class="ty ${e.type}">${TYLBL[e.type]||'XP'}</span><span><span class="lb">${esc(e.label)}</span><br><span class="dt">${fmtDY(e.d)}</span></span><span class="xp num">+${e.xp.toLocaleString()}</span></div>`).join(''):'<div class="empty">No results yet.</div>'}</div>`;
    const ms = S.matches.slice().sort((a,b)=>a.d<b.d?1:-1);
    if (ms.length) body += `<div class="card"><h3 class="disp">Match reports</h3>${ms.map(m=>`<div class="res"><span class="ty match">${m.res}</span><span><span class="lb">${m.opp?'v '+esc(m.opp):'Match'}${m.potm?' ★':''}</span><br><span class="dt">${fmtDY(m.d)} · #${(m.pos||[]).join(', #')||'–'} · catches ${m.cw}/${m.ca} · plays ${m.plays} · decisions ${m.dec}/10</span></span><button class="x" data-a="del" data-k="matches" data-id="${m.id}" aria-label="Delete">×</button></div>`).join('')}</div>`;
    const hs = S.honours.slice().sort((a,b)=>a.d<b.d?1:-1);
    if (hs.length) body += `<div class="card"><h3 class="disp">Honours</h3>${hs.map(h=>`<div class="res"><span class="ty honour">★</span><span><span class="lb">${HONOURS.find(x=>x.id===h.type).label}</span><br><span class="dt">${fmtDY(h.d)}</span></span><button class="x" data-a="del" data-k="honours" data-id="${h.id}" aria-label="Delete">×</button></div>`).join('')}</div>`;
  } else if (ui.progTab==='fixtures'){
    const t = today();
    const fx = [...S.fixtures.map(f=>({...f,kind:'fx'})), ...S.plans.filter(p=>p.status!=='done'&&p.end).map(p=>({id:p.id,d:p.end,label:p.name+' ends',kind:'plan'}))].sort((a,b)=>a.d<b.d?-1:1);
    const up = fx.filter(f=>f.d>=t), past = fx.filter(f=>f.d<t);
    const row = f => `<div class="res"><span class="ty">${fmtD(f.d).toUpperCase()}</span><span><span class="lb">${esc(f.label)}</span><br><span class="dt">${f.d>=t?daysBetween(t,f.d)+' days':'played'}</span></span>${f.kind==='fx'?`<button class="x" data-a="del" data-k="fixtures" data-id="${f.id}" aria-label="Delete">×</button>`:'<span></span>'}</div>`;
    body = `<div class="card"><div class="row"><h3 class="disp grow">Upcoming</h3><button class="btn small" data-a="fixture">+ Fixture</button></div>${up.length?up.map(row).join(''):'<div class="empty">Nothing on the calendar.</div>'}</div>
      ${past.length?`<div class="card"><h3 class="disp">Past</h3>${past.reverse().map(row).join('')}</div>`:''}`;
  } else {
    body = `<div class="card"><p style="margin:0 0 10px">Your rating at every outfield position: ability + experience bonus. ★ = best position. Tap one for the breakdown.</p>${pitch(c)}
      ${c.iq?`<div class="val" style="margin-top:10px">Hurling IQ <b>${c.iq.rating}</b> · ${c.iq.plays.toFixed(1)} plays/game · decisions ${c.iq.dec.toFixed(1)}/10 (last 5)</div>`:'<div class="val" style="margin-top:10px">Hurling IQ and catching come from post-match reports.</div>'}</div>`;
  }
  return phead('Matchday Programme', `Season record · ${esc(S.name||'Player')}`) +
    `<nav class="tabs">${tabs.map(([k,l])=>`<button class="tab ${ui.progTab===k?'on':''}" data-a="ptab" data-id="${k}">${l}</button>`).join('')}</nav><div class="wrap">${body}</div>`;
}
function pitch(c, pick){
  const lines = [[2,3,4],[5,6,7],[8,9],[10,11,12],[13,14,15]];
  const P = n => c.positions.find(p=>p.n===n);
  return `<div class="pitch">${lines.map(l=>`<div class="pline">${l.map(n=>{ const p=P(n);
      if (pick) return `<button type="button" class="pos ${pick.includes(n)?'sel':''}" data-a="pickpos" data-id="${n}"><span class="pn">#${n}</span><b class="num" style="font-size:16px">${p.name.replace('Right ','R ').replace('Left ','L ')}</b></button>`;
      return `<button class="pos ${c.best.n===n?'best':''}" data-a="posinfo" data-id="${n}"><span class="pn">#${n} ${p.name}</span><b class="num">${p.total}${c.best.n===n?'★':''}</b>${p.bonus?`<span class="bn">${p.base} +${p.bonus}</span>`:`<span class="pn">${p.games?p.games+' gms':'no games'}</span>`}</button>`;}).join('')}</div>`).join('')}
    <div class="pitchlbl">as the programme lists it: backs at the top</div></div>`;
}

// ---------- trophies ----------
function trophiesPage(c){
  const cnt = t => S.honours.filter(h=>h.type===t).length;
  const honours = HONOURS.map(h=>{ const n=cnt(h.id); return `<div class="tro ${n?'':'locked'}">${trophySVG(0,false,true)}<b>${h.label}</b>${n?`×${n}`:'—'}</div>`; }).join('');
  const badges = BADGES.map(b=>`<div class="tro ${S.badges[b.id]?'':'locked'}">${medalSVG(S.badges[b.id]?'#f4c542':'#999')}<b>${b.label}</b>${S.badges[b.id]?fmtD(S.badges[b.id]):'locked'}</div>`).join('');
  const college = S.grades.filter(g=>g.grade==='A1'||g.grade==='A2');
  const plans = S.plans.filter(p=>p.status==='done'&&p.payout>0);
  return phead('Trophy Cabinet', `${trophyCount()} won`) + `<div class="wrap">
    <div class="shelf"><h4 class="disp">Honours</h4>${honours}</div>
    <div class="shelf"><h4 class="disp">Milestones</h4>${badges}</div>
    <div class="shelf"><h4 class="disp">College: A1s and A2s</h4>${college.length?college.map(g=>`<div class="tro">${medalSVG(g.grade==='A1'?'#f4c542':'#cfd6e0')}<b>${g.grade}</b>${esc(g.module)}</div>`).join(''):'<div class="tro locked" style="grid-column:1/-1">None yet</div>'}</div>
    <div class="shelf"><h4 class="disp">Plans completed</h4>${plans.length?plans.map(p=>`<div class="tro">${medalSVG(p.payout>=2000?'#f4c542':'#cfd6e0')}<b>${esc(p.name)}</b>+${p.payout}</div>`).join(''):'<div class="tro locked" style="grid-column:1/-1">None yet</div>'}</div>
  </div>`;
}
function medalSVG(col){ return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 4 L32 26 L42 4" fill="none" stroke="${S.calledUp?'#c8102e':'#1a4fb4'}" stroke-width="8"/><circle cx="32" cy="40" r="18" fill="${col}" stroke="rgba(0,0,0,.25)" stroke-width="2"/><circle cx="32" cy="40" r="11" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2"/></svg>`; }

// ---------- plans ----------
function plansPage(c){
  const act = S.plans.filter(p=>p.status!=='done'); const done = S.plans.filter(p=>p.status==='done');
  const pc = p => p.total ? Math.min(1,p.done/p.total) : 0;
  const pay = p => { const x=pc(p); return x>=.9?2000:x>=.75?1000:0; };
  return phead('Plans', 'Training and study plans · 90%+ = 2,000 XP · 75–89% = 1,000 XP') + `<div class="wrap">
    <button class="btn wide" data-a="plan" style="margin-bottom:12px">+ New plan</button>
    ${act.length?act.map(p=>`<div class="card"><div class="row"><div class="grow"><h3 class="disp" style="margin:0">${esc(p.name)}</h3><div class="val">${p.kind==='study'?'Study':'Training'} plan${p.end?` · ends ${fmtD(p.end)}`:''}</div></div><span class="rtnum num">${Math.round(pc(p)*100)}%</span></div>
      <div class="planbar"><div class="plates">${barbellSVG(pc(p))}</div></div>
      <div class="val">${p.done} of ${p.total} sessions · finishing now pays <b>${pay(p).toLocaleString()} XP</b></div>
      <div class="btns"><button class="btn" data-a="pdone" data-id="${p.id}">+1 session done</button><button class="btn ghost small" data-a="pundo" data-id="${p.id}">−1</button><button class="btn ghost small" data-a="pfinish" data-id="${p.id}">Finish plan</button><button class="x" data-a="del" data-k="plans" data-id="${p.id}" aria-label="Delete plan">×</button></div></div>`).join(''):'<div class="card empty">No active plan. Add the club 9-week gym or running programme, or a study plan.</div>'}
    ${done.length?`<div class="card"><h3 class="disp">Finished</h3>${done.map(p=>`<div class="res"><span class="ty plan">${Math.round(pc(p)*100)}%</span><span><span class="lb">${esc(p.name)}</span><br><span class="dt">${p.finished?fmtDY(p.finished):''}</span></span><span class="xp num">+${p.payout}</span></div>`).join('')}</div>`:''}
  </div>`;
}

// ---------- stats ----------
function historySeries(){
  const ds = new Set(); [S.logs,S.weights,S.matches,S.questLog,S.grades].forEach(a=>a.forEach(x=>ds.add(x.d)));
  const dates = [...ds].sort().slice(-40);
  return dates.map(d=>{ const c=compute(S,d); return {d, overall:c.overall, ...Object.fromEntries(CATS.map(k=>[k.id,c.cats[k.id].rating]))}; });
}
const CATCOL = {str:'#e4572e',ath:'#1a9e77',skl:'#f2a541',hlt:'#d6336c',knw:'#4c6ef5'};
function statsPage(c){
  const rows = [];
  for (const cat of CATS){
    if (cat.id==='knw') KNW_SUBS.forEach(k=>{ const v=c.subs['k_'+k.id]; rows.push(`<tr><td>${k.name}</td><td>${ENG_TIERS[v.tier]}</td><td class="r num">${v.rating}</td></tr>`); });
    else STATS.filter(s=>s.cat===cat.id).forEach(s=>{ const v=c.subs[s.id]; rows.push(`<tr><td>${s.name}<br><small style="color:var(--muted)">${v?fmtStat(s.id,v.value):'untested'}</small></td><td>${v?HURL_TIERS[v.tier]:'–'}</td><td class="r num">${v?v.rating:'–'}</td></tr>`); });
  }
  return phead('Stats', `Overall ${c.overall} · ${HURL_TIERS[tierOfRating(c.overall)]} · best position #${c.best.n} ${c.best.name} (${c.best.total})`) + `<div class="wrap">
    <div class="card"><h3 class="disp">Player shape</h3><div class="fig" id="radar"></div></div>
    <div class="card"><h3 class="disp">Rating over time</h3>
      <div class="seg" style="flex-wrap:wrap">${[['all','OVR'],...CATS.map(k=>[k.id,k.short])].map(([k,l])=>`<button class="${ui.statsCat===k?'on':''}" data-a="scat" data-id="${k}" style="flex:1 0 50px">${l}</button>`).join('')}</div>
      <div class="fig" id="line" style="margin-top:10px"></div><div class="legend" id="lineleg"></div></div>
    <div class="card"><h3 class="disp">Bodyweight</h3><div class="fig" id="bw"></div></div>
    <div class="card"><h3 class="disp">Every rating</h3><table class="tbl"><thead><tr><th>Test</th><th>Tier</th><th class="r">Rating</th></tr></thead><tbody>${rows.join('')}</tbody></table>
      ${c.iq?`<p class="val">Hurling IQ: <b>${c.iq.rating}</b> (not part of Overall)</p>`:''}</div>
    <div class="card"><h3 class="disp">Claude and backup</h3><p class="val" style="margin-top:0">Send your full report to Claude: tap Send, then choose the Claude app in the share sheet.</p>
      <div class="btns"><button class="btn" data-a="claude">Send to Claude</button><button class="btn ghost" data-a="copy">Copy report</button></div>
      <div class="btns"><button class="btn ghost" data-a="export">Export backup</button><label class="btn ghost" style="display:inline-flex;align-items:center">Import backup<input type="file" accept="application/json,.json" data-a="import" hidden></label><button class="btn ghost" data-a="settings">Settings</button></div></div>
  </div>`;
}
function drawCharts(c){
  // radar
  const rd = $('#radar'); if (rd){
    const W=320,H=280,cx=160,cy=145,R=105; const ang = i => -Math.PI/2 + i*2*Math.PI/5;
    const pt = (i,v) => { const r = R*(v-40)/59; return [cx+r*Math.cos(ang(i)), cy+r*Math.sin(ang(i))]; };
    let g=''; for (const lv of [50,60,70,78,85,92,99]){ g += `<polygon points="${CATS.map((_,i)=>pt(i,lv).join(',')).join(' ')}" fill="none" stroke="#e3e8f1"/>`; }
    const poly = CATS.map((k,i)=>pt(i,c.cats[k.id].rating).join(',')).join(' ');
    const lab = CATS.map((k,i)=>{ const [x,y]=pt(i,112); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-family="Oswald,sans-serif" fill="#0d1a33">${k.short} ${c.cats[k.id].rating}</text>`; }).join('');
    rd.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${g}<polygon points="${poly}" fill="rgba(26,79,180,.25)" stroke="var(--c1)" stroke-width="2.5"/>${lab}</svg>`;
  }
  // line
  const ln = $('#line'); if (ln){
    const hs = historySeries();
    if (hs.length<2){ ln.innerHTML='<div class="empty">Log a few results on different days to see your trend.</div>'; $('#lineleg').innerHTML=''; }
    else {
      const keys = ui.statsCat==='all' ? ['overall'] : [ui.statsCat];
      const W=340,H=200,pl=30,pr=10,pt=10,pb=24; const xs = i => pl+(W-pl-pr)*i/(hs.length-1);
      const vals = hs.flatMap(h=>keys.map(k=>h[k])); const lo=Math.max(40,Math.floor((Math.min(...vals)-3)/5)*5), hi=Math.min(99,Math.ceil((Math.max(...vals)+3)/5)*5);
      const ys = v => pt+(H-pt-pb)*(1-(v-lo)/(hi-lo||1));
      let grid=''; for(let v=lo; v<=hi; v+=5){ grid+=`<line x1="${pl}" x2="${W-pr}" y1="${ys(v)}" y2="${ys(v)}" stroke="#eef1f6"/><text x="${pl-6}" y="${ys(v)+4}" text-anchor="end" font-size="10" fill="#5b6880">${v}</text>`; }
      const col = k => k==='overall' ? 'var(--c1)' : CATCOL[k];
      const paths = keys.map(k=>`<path d="${hs.map((h,i)=>(i?'L':'M')+xs(i)+' '+ys(h[k])).join(' ')}" fill="none" stroke="${col(k)}" stroke-width="2.5"/>`+hs.map((h,i)=>`<circle cx="${xs(i)}" cy="${ys(h[k])}" r="3" fill="${col(k)}"/>`).join('')).join('');
      const xl = `<text x="${pl}" y="${H-6}" font-size="10" fill="#5b6880">${fmtD(hs[0].d)}</text><text x="${W-pr}" y="${H-6}" font-size="10" fill="#5b6880" text-anchor="end">${fmtD(hs[hs.length-1].d)}</text>`;
      ln.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${grid}${paths}${xl}</svg>`;
      $('#lineleg').innerHTML = keys.map(k=>`<span><i style="background:${col(k)}"></i>${k==='overall'?'Overall':CAT[k].name}: ${hs[0][k]} → ${hs[hs.length-1][k]}</span>`).join('');
    }
  }
  const bw = $('#bw'); if (bw){
    const ws = S.weights.slice().sort((a,b)=>a.d<b.d?-1:1);
    if (ws.length<2){ bw.innerHTML='<div class="empty">Log your weight on a few days to see the trend.</div>'; }
    else {
      const W=340,H=170,pl=34,pr=10,pt=10,pb=22; const t0=new Date(ws[0].d), t1=new Date(ws[ws.length-1].d); const span=(t1-t0)||1;
      const sameDay = t1-t0===0; const xs = (d,i) => pl+(W-pl-pr)*(sameDay ? i/(ws.length-1) : (new Date(d)-t0)/span);
      const lo=Math.floor(Math.min(...ws.map(w=>w.kg),78)-1), hi=Math.ceil(Math.max(...ws.map(w=>w.kg))+1); const ys=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo||1));
      let grid=''; const step = hi-lo>12?4:2; for(let v=Math.ceil(lo/step)*step; v<=hi; v+=step) grid+=`<line x1="${pl}" x2="${W-pr}" y1="${ys(v)}" y2="${ys(v)}" stroke="#eef1f6"/><text x="${pl-6}" y="${ys(v)+4}" text-anchor="end" font-size="10" fill="#5b6880">${v}</text>`;
      const goal = `<line x1="${pl}" x2="${W-pr}" y1="${ys(80)}" y2="${ys(80)}" stroke="var(--good)" stroke-dasharray="5 4"/><text x="${W-pr}" y="${ys(80)-4}" text-anchor="end" font-size="10" fill="var(--good)">80kg</text>`;
      bw.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${grid}${goal}<path d="${ws.map((w,i)=>(i?'L':'M')+xs(w.d,i)+' '+ys(w.kg)).join(' ')}" fill="none" stroke="var(--c1)" stroke-width="2.5"/>${ws.map((w,i)=>`<circle cx="${xs(w.d,i)}" cy="${ys(w.kg)}" r="2.5" fill="var(--c1)"/>`).join('')}
        <text x="${pl}" y="${H-5}" font-size="10" fill="#5b6880">${fmtD(ws[0].d)}</text><text x="${W-pr}" y="${H-5}" font-size="10" fill="#5b6880" text-anchor="end">${fmtD(ws[ws.length-1].d)} · ${ws[ws.length-1].kg}kg</text></svg>`;
    }
  }
}

// ---------- sheets ----------
function sheet(html){ closeSheet(); const d=document.createElement('div'); d.className='sheetbg'; d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; d.addEventListener('click',e=>{ if(e.target===d) closeSheet(); }); document.body.appendChild(d); const i=d.querySelector('input:not([type=hidden]):not([type=date])'); if(i) setTimeout(()=>i.focus(),60); }
function closeSheet(){ document.querySelectorAll('.sheetbg').forEach(x=>x.remove()); }
const dateField = (v=today()) => `<label class="f"><span>Date</span><input type="date" name="d" value="${v}" max="${today()}"></label>`;
const btnRow = (label='Save') => `<div class="btns"><button class="btn grow" type="submit">${label}</button><button class="btn ghost" type="button" data-a="close">Cancel</button></div>`;
function gauntletGrid(){ return `<div class="gauntlet" data-g="0"><span></span><b>Left</b><b>Centre</b><b>Right</b>
  ${[['21',1],['45',2],['65',3]].map(([m,p])=>`<b>${m} <small>(${p}pt)</small></b>${[0,1,2].map(i=>`<button type="button" data-a="gshot" data-pts="${p}">✗</button>`).join('')}`).join('')}</div>
  <div class="val" style="margin-top:6px">Score: <b class="num" id="gscore">0</b>/18</div>`; }
function inputsFor(s, prefix=''){
  if (s.input==='lift') return `<div class="two"><label class="f"><span>Weight (kg)</span><input name="${prefix}w" type="number" inputmode="decimal" step="0.5" min="0"></label><label class="f"><span>Reps</span><input name="${prefix}r" type="number" inputmode="numeric" min="1" max="20" value="1"></label></div>`;
  if (s.input==='time') return `<label class="f"><span>Time (m:ss)</span><input name="${prefix}v" inputmode="text" placeholder="4:35"></label>`;
  if (s.input==='gauntlet') return gauntletGrid()+`<input type="hidden" name="${prefix}v" value="0">`;
  return `<label class="f"><span>${s.name} (${s.unit.replace(/^\//,'out of ')})</span><input name="${prefix}v" type="number" inputmode="decimal" step="${s.step||1}" min="0"></label>`;
}
function readStat(s, fd, prefix=''){
  if (s.input==='lift'){ const w=parseFloat(fd.get(prefix+'w')), r=parseInt(fd.get(prefix+'r')||'1'); return w>0&&r>0 ? {w, r} : null; }
  if (s.input==='time'){ const v=parseTime(fd.get(prefix+'v')||''); return v>0?{value:v}:null; }
  if (s.input==='gauntlet'){ const raw=fd.get(prefix+'v'); if(raw===''||raw===null) return null; return {value:+raw}; }
  const v = parseFloat(fd.get(prefix+'v')); return isNaN(v)?null:{value:v};
}
function openLog(id){
  const s = STAT[id];
  sheet(`<form data-f="log" data-id="${id}"><h2 class="disp">${s.name}</h2><p class="how">${s.how}</p>${inputsFor(s)}${dateField()}${btnRow()}</form>`);
}
function openWeight(){ sheet(`<form data-f="weight"><h2 class="disp">Bodyweight</h2><label class="f"><span>Weight (kg)</span><input name="kg" type="number" inputmode="decimal" step="0.05" min="30" max="200"></label>${dateField()}${btnRow()}</form>`); }
function openGrade(){ sheet(`<form data-f="grade"><h2 class="disp">Module result</h2><p class="how">A1 2,500 · A2 1,500 · B1 1,000 · B2/B3 600 · C 300 · Pass 100</p>
  <label class="f"><span>Module</span><input name="module" placeholder="e.g. Engineering Maths 2" required></label>
  <label class="f"><span>Grade</span><select name="grade">${GRADES.map(g=>`<option>${g}</option>`).join('')}</select></label>
  <label class="f row" style="gap:10px"><input type="checkbox" name="maths" style="width:24px;min-height:24px"> <span style="margin:0">Maths module (counts towards Mathematics)</span></label>${dateField()}${btnRow()}</form>`); }
let matchDraft = null;
function openMatch(){
  matchDraft = {pos:[], res:'W', potm:false};
  const c = compute();
  sheet(`<form data-f="match"><h2 class="disp">Post-Match Report</h2>
    <label class="f"><span>Opponent</span><input name="opp" placeholder="Opponent"></label>
    <div class="f"><span>Result</span><div class="seg" data-seg="res">${['W','D','L'].map(r=>`<button type="button" class="${r==='W'?'on':''}" data-a="seg" data-id="${r}">${r==='W'?'Win':r==='D'?'Draw':'Loss'}</button>`).join('')}</div></div>
    <div class="f"><span>Position(s) played: tap all</span><div class="posgrid">${pitch(c, matchDraft.pos)}</div></div>
    <div class="two"><label class="f"><span>Catches won</span><input name="cw" type="number" inputmode="numeric" min="0" value="0"></label><label class="f"><span>Catches attempted</span><input name="ca" type="number" inputmode="numeric" min="0" value="0"></label></div>
    <label class="f"><span>Plays made (turnovers won + interceptions + assists)</span><input name="plays" type="number" inputmode="numeric" min="0" value="0"></label>
    <label class="f"><span>Decision-making: <b id="decv">7</b>/10</span><input name="dec" type="range" min="1" max="10" value="7" style="padding:0" data-a="decr"></label>
    <div class="f"><span>Player of the match</span><div class="seg" data-seg="potm"><button type="button" data-a="potm" data-id="0" class="on">No</button><button type="button" data-a="potm" data-id="1">Yes ★</button></div></div>
    ${dateField()}${btnRow('Submit report')}</form>`);
}
function openHonour(){ sheet(`<form data-f="honour"><h2 class="disp">Log an honour</h2><label class="f"><span>Honour</span><select name="type">${HONOURS.map(h=>`<option value="${h.id}">${h.label} (+${h.xp.toLocaleString()})</option>`).join('')}</select></label>
  <p class="how">A county panel call-up switches the app to Carlow colours.</p>${dateField()}${btnRow()}</form>`); }
function openFixture(){ sheet(`<form data-f="fixture"><h2 class="disp">Add fixture</h2><label class="f"><span>What</span><input name="label" placeholder="e.g. Championship R1, Maths exam" required></label><label class="f"><span>Date</span><input type="date" name="d" value="${today()}" required></label>${btnRow()}</form>`); }
function openPlan(){ sheet(`<form data-f="plan"><h2 class="disp">New plan</h2>
  <label class="f"><span>Name</span><input name="name" placeholder="Club 9-week gym programme" required></label>
  <div class="f"><span>Type</span><div class="seg" data-seg="kind"><button type="button" class="on" data-a="seg" data-id="training">Training</button><button type="button" data-a="seg" data-id="study">Study</button></div></div>
  <label class="f"><span>Total sessions or days</span><input name="total" type="number" inputmode="numeric" min="1" value="27" required></label>
  <div class="two"><label class="f"><span>Start</span><input type="date" name="start" value="${today()}"></label><label class="f"><span>End</span><input type="date" name="end"></label></div>${btnRow('Create plan')}</form>`); }
function openSettings(){ sheet(`<form data-f="settings"><h2 class="disp">Settings</h2>
  <label class="f"><span>Player name</span><input name="name" value="${esc(S.name)}"></label>
  <label class="f"><span>Starting weight (kg), used for "15kg down"</span><input name="sw" type="number" step="0.1" value="${S.startWeight}"></label>
  <label class="f"><span>Alcohol-free since</span><input name="af" type="date" value="${S.alcoholFreeSince||''}"></label>
  ${btnRow()}<div class="btns"><button type="button" class="btn ghost" data-a="afreset">Restart streak from today</button><button type="button" class="btn ghost" data-a="rerun">Re-run pre-season testing</button></div>
  <div class="btns"><button type="button" class="btn danger" data-a="wipe">Erase everything</button></div></form>`); }
function confirmBox(msg, yes, onYes){ sheet(`<h2 class="disp">Are you sure?</h2><p>${msg}</p><div class="btns"><button class="btn danger grow" data-a="yes">${yes}</button><button class="btn ghost" data-a="close">Cancel</button></div>`); pendingConfirm = onYes; }
let pendingConfirm = null;
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2400); }

// ---------- reveal after earning XP ----------
function act(fn){
  const L0 = levelInfo().level, O0 = compute().overall; pending = [];
  fn(); settle(); save(); closeSheet(); render();
  const L1 = levelInfo().level, O1 = compute().overall;
  if (pending.length || O1!==O0){
    const tot = pending.reduce((a,e)=>a+e.xp,0);
    const d = document.createElement('div'); d.className='reveal';
    d.innerHTML = `<div class="rcard"><h2 class="disp">${L1>L0?`LEVEL UP: ${L1}`:tot?'XP EARNED':'RATING UPDATE'}</h2>
      ${tot?`<div class="tot num">+${tot.toLocaleString()}</div>`:''}
      ${O1!==O0?`<div class="disp" style="font-size:20px">Overall ${O0} → <b>${O1}</b></div>`:''}
      ${pending.length?`<div class="rlist">${pending.map(e=>`<div><span>${esc(e.label)}</span><b class="num">+${e.xp}</b></div>`).join('')}</div>`:'<div style="height:12px"></div>'}
      <button class="btn wide">Nice one</button></div>`;
    d.addEventListener('click', e=>{ if(e.target.closest('button')||e.target===d) d.remove(); });
    document.body.appendChild(d);
  } else toast('Saved');
  pending = [];
}

// ---------- Claude + backup ----------
async function shareOrCopy(withFile){
  const text = summaryText();
  try{
    if (withFile && navigator.share){
      const file = new File([JSON.stringify(S,null,1)], `career-mode-${today()}.json`, {type:'application/json'});
      if (navigator.canShare && navigator.canShare({files:[file]})) { await navigator.share({title:'Career Mode report', text, files:[file]}); return; }
      await navigator.share({title:'Career Mode report', text}); return;
    }
    await navigator.clipboard.writeText(text); toast('Report copied. Paste it into Claude.');
  }catch(e){ if (e && e.name==='AbortError') return; try{ await navigator.clipboard.writeText(text); toast('Report copied. Paste it into Claude.'); }catch(_){ toast('Could not share on this device'); } }
}
async function exportBackup(){
  const data = JSON.stringify(S); const name = `career-mode-backup-${today()}.json`;
  try{ const file = new File([data], name, {type:'application/json'}); if (navigator.canShare && navigator.canShare({files:[file]})) { await navigator.share({files:[file], title:'Career Mode backup'}); return; } }catch(e){ if(e&&e.name==='AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data],{type:'application/json'})); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
function importBackup(file){
  const r = new FileReader(); r.onload = () => { try{ const d = JSON.parse(r.result); if(!d || !Array.isArray(d.events)) throw 0;
    confirmBox('This replaces everything in the app with the backup.', 'Import', ()=>{ S = Object.assign(blankState(), d); save(); closeSheet(); render(); toast('Backup imported'); }); }catch(e){ toast('That file is not a Career Mode backup'); } };
  r.readAsText(file);
}

// ---------- onboarding: pre-season testing ----------
const OB_STEPS = ['welcome','str','ath','skl','hlt','knw'];
function onboarding(){
  if (!ui.ob) ui.ob = {name:S.name||'', bw:'', sw:S.startWeight, af:S.alcoholFreeSince||'2026-11-12', v:{ speed:{value:8.86}, chins:{value:6} }, q:{...S.quests}};
  const step = OB_STEPS[ui.obStep]; const bar = `<div class="obsteps">${OB_STEPS.map((_,i)=>`<i class="${i<=ui.obStep?'on':''}"></i>`).join('')}</div>`;
  const nav = (last) => `<div class="btns" style="margin-top:16px">${ui.obStep?'<button type="button" class="btn ghost" data-a="obback">Back</button>':''}<button class="btn grow" type="submit" style="background:#fff;color:var(--c1d)">${last?'Finish pre-season':'Next'}</button></div>`;
  let inner = '';
  if (step==='welcome'){
    inner = `<h1 class="disp">PRE-SEASON TESTING</h1><p>Log your baselines and the app builds your player card. Skip anything you haven't tested; you can log it later.</p>
      <div class="card"><label class="f"><span>Player name</span><input name="name" value="${esc(ui.ob.name)}" placeholder="Your name"></label>
      <label class="f"><span>Current bodyweight (kg): needed for strength ratings</span><input name="bw" type="number" inputmode="decimal" step="0.05" value="${esc(ui.ob.bw)}" required></label>
      <label class="f"><span>Starting weight (kg)</span><input name="sw" type="number" inputmode="decimal" step="0.1" value="${esc(ui.ob.sw)}"></label>
      <label class="f"><span>Alcohol-free since</span><input name="af" type="date" value="${esc(ui.ob.af)}"></label></div>`;
  } else if (step==='knw'){
    inner = `<h1 class="disp">KNOWLEDGE</h1><p>How far along each quest chain are you already?</p><div class="card">${KNW_SUBS.map(k=>`<label class="f"><span>${QUESTS[k.id].name}</span><select name="q_${k.id}">${[0,1,2,3,4,5,6].map(n=>`<option value="${n}" ${ui.ob.q[k.id]===n?'selected':''}>${n===0?'None yet':'Up to: '+QUESTS[k.id].steps[n-1]}</option>`).join('')}</select></label>`).join('')}
      <p class="skipnote">Module grades can be logged on the Knowledge page.</p></div>`;
  } else {
    const titles = {str:'STRENGTH',ath:'ATHLETICISM',skl:'SKILLS',hlt:'HEALTH'};
    const list = STATS.filter(s=>s.cat===step && s.input!=='derived');
    inner = `<h1 class="disp">${titles[step]}</h1><p>Leave blank to skip.</p>${list.map(s=>{ const pv=ui.ob.v[s.id]; let html=inputsFor(s, s.id+'_');
        if (pv){ if (s.input==='lift'){ html=html.replace(`name="${s.id}_w"`,`name="${s.id}_w" value="${pv.w}"`).replace(`name="${s.id}_r" type="number" inputmode="numeric" min="1" max="20" value="1"`,`name="${s.id}_r" type="number" inputmode="numeric" min="1" max="20" value="${pv.r}"`); }
          else if (s.input==='time') html=html.replace(`name="${s.id}_v"`,`name="${s.id}_v" value="${fmtTime(pv.value)}"`);
          else if (s.input!=='gauntlet') html=html.replace(`name="${s.id}_v"`,`name="${s.id}_v" value="${pv.value}"`); }
        if (s.input==='gauntlet') html = `<label class="f"><span>Accuracy gauntlet score (out of 18)</span><input name="gaunt_v" type="number" inputmode="numeric" min="0" max="18" value="${pv?pv.value:''}"></label>`;
        return `<div class="card"><h3 class="disp" style="margin-bottom:2px">${s.name}</h3><p class="skipnote" style="margin:0 0 4px">${s.how}${(s.id==='speed'||s.id==='chins')?' Pre-filled from your October test.':''}</p>${html}</div>`; }).join('')}`;
  }
  return `<main class="ob">${bar}<form data-f="ob">${inner}${nav(step==='knw')}</form></main>`;
}
function obCollect(form){
  const fd = new FormData(form); const step = OB_STEPS[ui.obStep];
  if (step==='welcome'){ ui.ob.name=fd.get('name')||''; ui.ob.bw=fd.get('bw'); ui.ob.sw=parseFloat(fd.get('sw'))||93.5; ui.ob.af=fd.get('af')||''; }
  else if (step==='knw'){ KNW_SUBS.forEach(k=>ui.ob.q[k.id]=+fd.get('q_'+k.id)); }
  else STATS.filter(s=>s.cat===step && s.input!=='derived').forEach(s=>{
    if (s.input==='gauntlet'){ const v=fd.get('gaunt_v'); if (v!==''&&v!==null) ui.ob.v[s.id]={value:Math.min(18,+v)}; else delete ui.ob.v[s.id]; return; }
    const r = readStat(s, fd, s.id+'_'); if (r) ui.ob.v[s.id]=r; else delete ui.ob.v[s.id]; });
}
function obFinish(){
  const o = ui.ob; const d = today();
  act(()=>{
    S.name = o.name; S.startWeight = o.sw; S.alcoholFreeSince = o.af || null;
    if (parseFloat(o.bw)>0 && !S.weights.some(w=>w.d===d && w.kg===parseFloat(o.bw))) logWeight(parseFloat(o.bw), d);
    for (const id in o.v) logResult(id, o.v[id], d, true);
    for (const k of KNW_SUBS){ const have = S.questLog.filter(q=>q.chain===k.id).length; for (let i=have;i<o.q[k.id];i++){ S.questLog.push({id:uid(), d, chain:k.id, step:i}); } }
    if (!S.fixtures.some(f=>f.label.includes('1.2km'))) S.fixtures.push({id:uid(), d:'2027-02-15', label:'1.2km time trial (club test)'});
    S.onboarded = true; addEvent('plan','Pre-season testing complete',250,'ob',d);
    ui.ob=null; ui.obStep=0; location.hash='home';
  });
}

// ---------- events ----------
document.addEventListener('click', e=>{
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a, id = el.dataset.id;
  if (el.tagName==='INPUT' && el.type!=='checkbox') return;
  switch(a){
    case 'go': go(id); break;
    case 'cat': go('cat-'+id); break;
    case 'log': openLog(id); break;
    case 'info': sheet(`<h2 class="disp">${STAT[id].name}</h2><p>${STAT[id].how}</p><table class="tbl"><tbody>${STAT[id].thr.map((t,i)=>`<tr><td>${HURL_TIERS[i+1]}</td><td class="r num">${STAT[id].input==='time'?fmtTime(t):t}${STAT[id].unit?' '+STAT[id].unit:''}</td></tr>`).join('')}</tbody></table><div class="btns"><button class="btn wide" data-a="close">Close</button></div>`); break;
    case 'weight': openWeight(); break;
    case 'grade': openGrade(); break;
    case 'match': openMatch(); break;
    case 'honour': openHonour(); break;
    case 'fixture': openFixture(); break;
    case 'plan': openPlan(); break;
    case 'settings': openSettings(); break;
    case 'close': closeSheet(); break;
    case 'yes': { const f=pendingConfirm; pendingConfirm=null; closeSheet(); if(f) f(); break; }
    case 'del': confirmBox('Delete this entry? Any XP it earned (except promotions) is removed.', 'Delete', ()=>act(()=>deleteEntry(el.dataset.k, id))); break;
    case 'quest': act(()=>completeQuest(id)); break;
    case 'unquest': act(()=>undoQuest(id)); break;
    case 'abs': confirmBox('Claim the "First visible abs" badge? Be honest!', 'Claim it', ()=>act(()=>{ S.badges.abs=today(); addEvent('badge','First visible abs',500,'badge:abs'); })); break;
    case 'ptab': ui.progTab=id; render(); break;
    case 'scat': ui.statsCat=id; render(); break;
    case 'posinfo': { const c=compute(); const p=c.positions.find(x=>x.n===+id); const f=POS_FORMULA[p.key];
      sheet(`<h2 class="disp">#${p.n} ${p.name}</h2><table class="tbl"><tbody>${Object.keys(f).map(k=>`<tr><td>${COMP_NAME[k]} × ${Math.round(f[k]*100)}%</td><td class="r num">${c.comp[k]??'40 (untested)'}</td></tr>`).join('')}
        <tr><td>Ability</td><td class="r num">${p.base}</td></tr><tr><td>Experience (${p.games} games)</td><td class="r num">+${p.bonus}</td></tr><tr><th>Position rating</th><th class="r num">${p.total}</th></tr></tbody></table>
        <p class="val">Experience: 1–4 games +1 · 5–9 +2 · 10–19 +3 · 20–34 +4 · 35+ +5. Same-line games count half; player of the match counts double.</p><div class="btns"><button class="btn wide" data-a="close">Close</button></div>`); break; }
    case 'pickpos': { const n=+id; const i=matchDraft.pos.indexOf(n); if(i>=0) matchDraft.pos.splice(i,1); else matchDraft.pos.push(n); el.classList.toggle('sel'); break; }
    case 'seg': { const box=el.closest('[data-seg]'); box.querySelectorAll('button').forEach(b=>b.classList.toggle('on', b===el)); if(box.dataset.seg==='res') matchDraft.res=id; break; }
    case 'potm': { el.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on', b===el)); matchDraft.potm = id==='1'; break; }
    case 'gshot': { el.classList.toggle('on'); el.textContent = el.classList.contains('on')?'✓':'✗'; const g=el.closest('.gauntlet'); const sc=[...g.querySelectorAll('button.on')].reduce((a,b)=>a+ +b.dataset.pts,0); $('#gscore').textContent=sc; const h=el.closest('form').querySelector('input[type=hidden]'); h.value=sc; break; }
    case 'pdone': act(()=>{ const p=S.plans.find(x=>x.id===id); p.done=Math.min(p.total,p.done+1); }); break;
    case 'pundo': act(()=>{ const p=S.plans.find(x=>x.id===id); p.done=Math.max(0,p.done-1); }); break;
    case 'pfinish': { const p=S.plans.find(x=>x.id===id); const pc=p.total?p.done/p.total:0; const xp=pc>=.9?2000:pc>=.75?1000:0;
      confirmBox(`Finish "${esc(p.name)}" at ${Math.round(pc*100)}%? That pays ${xp.toLocaleString()} XP.`, 'Finish', ()=>act(()=>finishPlan(id))); break; }
    case 'claude': shareOrCopy(true); break;
    case 'copy': shareOrCopy(false); break;
    case 'export': exportBackup(); break;
    case 'afreset': S.alcoholFreeSince=today(); save(); closeSheet(); render(); toast('Streak restarted. Go again.'); break;
    case 'rerun': closeSheet(); S.onboarded=false; ui.ob=null; ui.obStep=0; save(); render(); break;
    case 'wipe': confirmBox('This erases all your data on this phone. Export a backup first.', 'Erase', ()=>{ S=blankState(); save(); ui.ob=null; ui.obStep=0; render(); }); break;
    case 'obback': { const f=el.closest('form'); obCollect(f); ui.obStep--; render(); window.scrollTo(0,0); break; }
  }
});
document.addEventListener('input', e=>{ if (e.target.dataset.a==='decr') $('#decv').textContent = e.target.value; });
document.addEventListener('change', e=>{ if (e.target.dataset.a==='import' && e.target.files[0]) importBackup(e.target.files[0]); });
document.addEventListener('submit', e=>{
  e.preventDefault(); const f = e.target; const fd = new FormData(f); const kind = f.dataset.f;
  if (kind==='ob'){ obCollect(f); if (ui.obStep===0 && !(parseFloat(ui.ob.bw)>0)) { toast('Enter your bodyweight'); return; } if (ui.obStep<OB_STEPS.length-1){ ui.obStep++; render(); window.scrollTo(0,0); } else obFinish(); return; }
  if (kind==='log'){ const s=STAT[f.dataset.id]; const r=readStat(s,fd); if(!r){ toast('Enter a result'); return; } if (s.input==='lift' && !bodyweightAt(S)){ toast('Log your bodyweight first'); return; } act(()=>logResult(s.id, r, fd.get('d')||today())); return; }
  if (kind==='weight'){ const kg=parseFloat(fd.get('kg')); if(!(kg>0)) return toast('Enter a weight'); act(()=>logWeight(kg, fd.get('d')||today())); return; }
  if (kind==='grade'){ act(()=>logGrade(fd.get('module').trim(), fd.get('grade'), !!fd.get('maths'), fd.get('d')||today())); return; }
  if (kind==='match'){ const cw=+fd.get('ca')>=+fd.get('cw') ? +fd.get('cw') : +fd.get('ca'); act(()=>logMatch({d:fd.get('d')||today(), opp:(fd.get('opp')||'').trim(), res:matchDraft.res, potm:matchDraft.potm, cw, ca:+fd.get('ca')||0, plays:+fd.get('plays')||0, dec:+fd.get('dec')||7, pos:matchDraft.pos.slice().sort((a,b)=>a-b)})); return; }
  if (kind==='honour'){ act(()=>logHonour(fd.get('type'), fd.get('d')||today())); return; }
  if (kind==='fixture'){ S.fixtures.push({id:uid(), d:fd.get('d'), label:fd.get('label').trim()}); save(); closeSheet(); render(); toast('Fixture added'); return; }
  if (kind==='plan'){ const kindv = f.querySelector('[data-seg="kind"] .on')?.dataset.id || 'training'; S.plans.push({id:uid(), name:fd.get('name').trim(), kind:kindv, total:Math.max(1,+fd.get('total')), done:0, start:fd.get('start')||today(), end:fd.get('end')||'', status:'active', payout:0}); save(); closeSheet(); render(); toast('Plan created'); return; }
  if (kind==='settings'){ S.name=fd.get('name')||''; S.startWeight=parseFloat(fd.get('sw'))||S.startWeight; S.alcoholFreeSince=fd.get('af')||null; act(()=>{}); return; }
});

// boot
settle(); render();
if ('serviceWorker' in navigator) window.addEventListener('load', ()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
