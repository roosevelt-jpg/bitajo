/* BITAJO prototype runtime: icons, routing, tabs, modals, toasts, calculators, charts.
   Plain JS, no build step. Each HTML file holds <section class="screen" id="..."> blocks;
   the hash picks the visible one. Port each screen to a route/component in your app. */
{
const P = {
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/><path d="M6 6l9-3 1 3"/>',
  send:'<path d="M7 17L17 7M9 7h8v8"/>',
  receive:'<path d="M17 7L7 17M15 17H7V9"/>',
  swap:'<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>',
  gift:'<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8S10 3 7.5 4 9 8 12 8zm0 0s2-5 4.5-4S15 8 12 8z"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  piggy:'<path d="M5 11a7 6 0 0 1 12-3h2l-1 3 2 1v3l-2 1-1 3h-3v-2H9v2H6l-1-3a5 5 0 0 1 0-5z"/><circle cx="15" cy="11" r=".8" fill="currentColor"/>',
  link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  users:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  chart:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  check:'<path d="M20 6L9 17l-5-5"/>',
  x:'<path d="M18 6L6 18M6 6l12 12"/>',
  right:'<path d="M9 18l6-6-6-6"/>',
  left:'<path d="M15 18l-6-6 6-6"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  code:'<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  flag:'<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  star:'<path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/>',
  download:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  upload:'<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  camera:'<path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>',
  id:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/><path d="M14 10h4M14 14h4"/>',
  building:'<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  filter:'<path d="M3 4h18l-7 9v6l-4 2v-8z"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  refresh:'<path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M3 21v-5h5"/>',
  key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3M18 5l2 2"/>',
  flash:'<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4"/>',
  qr:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  trend:'<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
  alert:'<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  megaphone:'<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14"/>',
  layers:'<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
  percent:'<path d="M19 5L5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  tv:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M17 2l-5 5-5-5"/>',
  wifi:'<path d="M5 12.6a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01"/>',
  drop:'<path d="M12 2.7l5.7 5.6a8 8 0 1 1-11.4 0z"/>',
  ticket:'<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  activity:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'
};
const sprite = document.createElementNS('http://www.w3.org/2000/svg','svg');
sprite.setAttribute('style','display:none');
sprite.innerHTML = Object.entries(P).map(([k,v])=>`<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')
 + `<symbol id="logo" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#2433ff"/><path d="M12 9h9.5a6 6 0 0 1 3.7 10.7A6.6 6.6 0 0 1 22 31H12z" fill="#fff"/><circle cx="19.5" cy="15.3" r="2.6" fill="#2433ff"/><path d="M17 21h4.2a2.5 2.5 0 0 1 0 5H17z" fill="#d6ff3c"/></symbol>`;
document.body.prepend(sprite);

/* data-i="name" -> inline icon */
document.querySelectorAll('[data-i]').forEach(el=>{
  el.insertAdjacentHTML('afterbegin',`<svg class="i ${el.dataset.isz||''}" aria-hidden="true"><use href="#i-${el.dataset.i}"/></svg>`);
});
document.querySelectorAll('[data-logo]').forEach(el=>{
  el.innerHTML = `<svg class="mark" aria-hidden="true"><use href="#logo"/></svg><span>bitajo</span>`;
});

/* ---------- hash router ---------- */
const screens = [...document.querySelectorAll('.screen')];
function show(){
  if(!screens.length) return;
  const id = location.hash.slice(1);
  const target = screens.find(s=>s.id===id) || screens[0];
  screens.forEach(s=>s.classList.toggle('on', s===target));
  const navKey = target.dataset.nav || target.id;
  document.querySelectorAll('a[href^="#"]').forEach(a=>{
    if(a.closest('.screen')) return;
    a.classList.toggle('on', a.getAttribute('href')==='#'+navKey);
  });
  const t = target.dataset.title; if(t) document.querySelectorAll('[data-crumb]').forEach(c=>c.textContent=t);
  document.querySelector('.rail')?.classList.remove('open');
  document.querySelector('.topnav nav')?.classList.remove('open');
  window.scrollTo({top:0});
  requestAnimationFrame(drawCharts);
}
addEventListener('hashchange', show);

/* ---------- toast ---------- */
const toastEl = document.createElement('div'); toastEl.className='toast'; document.body.append(toastEl);
let tt; function toast(msg){toastEl.innerHTML=`<svg class="i"><use href="#i-check"/></svg><span></span>`;toastEl.querySelector('span').textContent=msg;toastEl.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('on'),2600)}
window.bitajoToast = toast;

/* ---------- clicks ---------- */
document.addEventListener('click', e=>{
  const t = e.target.closest('[data-open],[data-close],[data-toast],[data-copy],[data-tab],[data-seg],[data-choice],[data-toggle-rail],[data-toggle-nav],[data-hide-bal],[data-freeze],[data-go]');
  if(!t) { if(e.target.classList.contains('modal')) e.target.classList.remove('on'); return; }
  if(t.dataset.open){ document.getElementById(t.dataset.open)?.classList.add('on'); }
  if(t.hasAttribute('data-close')){ t.closest('.modal')?.classList.remove('on'); }
  if(t.dataset.toast){ toast(t.dataset.toast); }
  if(t.dataset.go){ location.hash = t.dataset.go; }
  if(t.dataset.copy){ navigator.clipboard?.writeText(t.dataset.copy).then(()=>toast('Copied to clipboard'),()=>toast('Copy: '+t.dataset.copy)); }
  if(t.dataset.tab){
    const box = t.closest('[data-tabs]');
    box.querySelectorAll(':scope [data-tab]').forEach(b=>b.classList.toggle('on', b===t));
    box.querySelectorAll(':scope .tabpane').forEach(p=>p.classList.toggle('on', p.dataset.pane===t.dataset.tab));
  }
  if(t.dataset.seg!==undefined){
    t.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on', b===t));
    const calc = t.closest('[data-calc]'); if(calc){ calc.dataset.mode = t.dataset.seg; runCalc(calc); }
  }
  if(t.dataset.choice!==undefined){
    const grp = t.closest('[data-choices]');
    if(grp && !grp.hasAttribute('data-multi')) grp.querySelectorAll('.choice').forEach(c=>c.classList.remove('on'));
    t.classList.toggle('on', grp?.hasAttribute('data-multi') ? undefined : true);
  }
  if(t.hasAttribute('data-toggle-rail')){ document.querySelector('.rail')?.classList.toggle('open'); }
  if(t.hasAttribute('data-toggle-nav')){ document.querySelector('.topnav nav')?.classList.toggle('open'); }
  if(t.hasAttribute('data-hide-bal')){ document.querySelectorAll('[data-bal]').forEach(b=>{ b.dataset.v ??= b.textContent; b.textContent = b.textContent.includes('•') ? b.dataset.v : '•••••••'; }); }
  if(t.hasAttribute('data-freeze')){ const c=document.getElementById(t.dataset.freeze); c?.classList.toggle('frozen'); t.querySelector('span').textContent = c?.classList.contains('frozen')?'Unfreeze card':'Freeze card'; toast(c?.classList.contains('frozen')?'Card frozen':'Card unfrozen'); }
});
document.addEventListener('submit', e=>{
  e.preventDefault();
  const f=e.target; if(f.dataset.toast) toast(f.dataset.toast);
  if(f.dataset.next) location.hash=f.dataset.next;
});
document.addEventListener('keydown', e=>{ if(e.key==='Escape') document.querySelectorAll('.modal.on').forEach(m=>m.classList.remove('on')); });

/* OTP boxes auto-advance */
document.querySelectorAll('.otp').forEach(g=>{
  const ins=[...g.querySelectorAll('input')];
  ins.forEach((inp,i)=>{
    inp.addEventListener('input',()=>{ inp.value=inp.value.replace(/\D/g,'').slice(-1); if(inp.value&&ins[i+1]) ins[i+1].focus(); });
    inp.addEventListener('keydown',ev=>{ if(ev.key==='Backspace'&&!inp.value&&ins[i-1]) ins[i-1].focus(); });
  });
});

/* simple table filter: <input data-filter="tableId"> */
document.querySelectorAll('[data-filter]').forEach(inp=>{
  inp.addEventListener('input',()=>{
    const q=inp.value.toLowerCase();
    document.querySelectorAll('#'+inp.dataset.filter+' tbody tr').forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?'':'none');
  });
});

/* ---------- prices & calculators (sample rates) ---------- */
const PX = {BTC:96420, ETH:3418, USDT:1, USDC:1, SOL:212.4, BNB:688, TRX:.241, USD:1, NGN:1/1598, GHS:1/15.42, KES:1/129.3};
const FIAT = {NGN:'₦',USD:'$',GHS:'GH₵',KES:'KSh'};
const FEE = .008;
window.BITAJO_PX = PX;
function fmt(v, code){
  const d = FIAT[code]!==undefined ? 2 : (v<1?6:v<100?4:6);
  const s = v.toLocaleString('en-US',{maximumFractionDigits: FIAT[code]!==undefined?2:Math.min(d,8), minimumFractionDigits: FIAT[code]!==undefined?2:0});
  return FIAT[code]!==undefined ? FIAT[code]+s : s+' '+code;
}
function runCalc(c){
  const amt = parseFloat((c.querySelector('[data-amt]')?.value||'0').replace(/,/g,''))||0;
  const from = c.querySelector('[data-from]')?.value, to = c.querySelector('[data-to]')?.value;
  if(!from||!to) return;
  const rate = PX[from]/PX[to]*(1-FEE);
  const out = amt*rate;
  c.querySelectorAll('[data-out]').forEach(o=>o.textContent = fmt(out,to));
  c.querySelectorAll('[data-outraw]').forEach(o=>{ o.value = out ? out.toFixed(FIAT[to]!==undefined?2:6) : ''; });
  c.querySelectorAll('[data-rate]').forEach(o=>o.textContent = `1 ${from} = ${fmt(rate,to)}`);
  c.querySelectorAll('[data-fee]').forEach(o=>o.textContent = fmt(amt*FEE,from));
  c.querySelectorAll('[data-usd]').forEach(o=>o.textContent = '≈ $'+(amt*PX[from]).toLocaleString('en-US',{maximumFractionDigits:2}));
}
document.querySelectorAll('[data-calc]').forEach(c=>{
  c.addEventListener('input',()=>runCalc(c)); c.addEventListener('change',()=>runCalc(c)); runCalc(c);
  c.querySelector('[data-flip]')?.addEventListener('click',()=>{ const f=c.querySelector('[data-from]'),t=c.querySelector('[data-to]'); const a=f.value; f.value=t.value; t.value=a; runCalc(c); });
});

/* ---------- charts: <div class="fig" data-chart="area|bars" data-pts="1,2,3" data-labels="a,b"> ---------- */
const ro = new ResizeObserver(()=>drawCharts());
document.querySelectorAll('.fig[data-chart]').forEach(f=>ro.observe(f));
function drawCharts(){
  document.querySelectorAll('.fig[data-chart]').forEach(f=>{
    if(!f.offsetParent) return;
    const W=f.clientWidth, H=f.clientHeight; if(!W||!H) return;
    const pts=f.dataset.pts.split(',').map(Number), labels=(f.dataset.labels||'').split(',');
    const L=8,R=8,T=16,B=labels[0]?26:8, min=Math.min(...pts)*.96, max=Math.max(...pts)*1.02;
    const x=i=>L+(W-L-R)*i/(pts.length-1), y=v=>T+(H-T-B)*(1-(v-min)/(max-min||1));
    const col = f.dataset.color||'var(--brand)';
    let svg='';
    if(f.dataset.chart==='area'){
      const d=pts.map((v,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
      const gid='g'+Math.random().toString(36).slice(2,7);
      svg+=`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`;
      [0,.5,1].forEach(g=>svg+=`<line x1="${L}" x2="${W-R}" y1="${T+(H-T-B)*g}" y2="${T+(H-T-B)*g}" stroke="var(--line)" stroke-dasharray="3 4"/>`);
      svg+=`<path d="${d}L${x(pts.length-1)},${H-B}L${x(0)},${H-B}Z" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`;
      const lx=x(pts.length-1), ly=y(pts.at(-1));
      svg+=`<circle cx="${lx}" cy="${ly}" r="5" fill="${col}" stroke="var(--bg)" stroke-width="3"/>`;
    } else {
      const bw=(W-L-R)/pts.length;
      pts.forEach((v,i)=>{const h=(H-T-B)*(v/Math.max(...pts));svg+=`<rect x="${L+bw*i+bw*.18}" y="${H-B-h}" width="${bw*.64}" height="${h}" rx="5" fill="${i===pts.length-1?col:'color-mix(in srgb,'+col+' 35%,transparent)'}"/>`;});
    }
    if(labels[0]){
      const step = W<520 ? Math.ceil(labels.length/4) : 1;
      labels.forEach((l,i)=>{ if(i%step) return; const lx = f.dataset.chart==='area'? x(i*(pts.length-1)/(labels.length-1)) : L+(W-L-R)/pts.length*(i+.5); svg+=`<text x="${lx}" y="${H-6}" font-size="12" fill="var(--muted)" text-anchor="${f.dataset.chart==='area'&&i===0?'start':f.dataset.chart==='area'&&i===labels.length-1?'end':'middle'}">${l}</text>`;});
    }
    let s=f.querySelector('svg'); if(!s){s=document.createElementNS('http://www.w3.org/2000/svg','svg');f.append(s);} s.innerHTML=svg;
  });
}
window.addEventListener('load',drawCharts);

/* theme toggle (prototype only) */
document.querySelectorAll('[data-theme-toggle]').forEach(b=>b.addEventListener('click',()=>{
  const r=document.documentElement; const dark = r.dataset.theme ? r.dataset.theme==='dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark?'light':'dark';
}));

/* stacked-table labels */
document.querySelectorAll('table.stack').forEach(t=>{const h=[...t.querySelectorAll('thead th')].map(th=>th.textContent);t.querySelectorAll('tbody tr').forEach(r=>[...r.cells].forEach((c,i)=>c.dataset.l=h[i]||''));});

show();
}
