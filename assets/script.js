// Thought Pro interactions

// Year in footer
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Mobile nav toggle
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
if (navToggle && navLinks){
  navToggle.addEventListener('click', () => {
    const open = navLinks.style.display === 'flex';
    navLinks.style.display = open ? 'none' : 'flex';
    navToggle.setAttribute('aria-expanded', String(!open));
  });
}

// Reduced motion preference and helpers
const rmKey = 'tp_reduced_motion';
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
function isReduced(){
  const saved = localStorage.getItem(rmKey);
  return saved ? saved === '1' : prefersReduced.matches;
}
function applyReducedMotionClass(){
  document.documentElement.classList.toggle('reduced-motion', isReduced());
}
applyReducedMotionClass();

// Smooth scroll for anchor links (respect reduced motion)
for (const a of document.querySelectorAll('a[href^="#"]')){
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (!id || id === '#') return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({behavior: isReduced() ? 'auto' : 'smooth', block:'start'});
    if (navLinks && getComputedStyle(navToggle).display !== 'none'){
      navLinks.style.display = 'none';
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  for (const entry of entries){
    if (entry.isIntersecting){
      entry.target.classList.add('visible');
      io.unobserve(entry.target);
    }
  }
},{threshold:.15});

for (const el of document.querySelectorAll('.reveal')) io.observe(el);

// Slider logic with drag + buttons + auto-play
(function(){
  const slider = document.querySelector('.slider');
  if (!slider) return;
  const track = slider.querySelector('.slider-track');
  const prev = slider.querySelector('.prev');
  const next = slider.querySelector('.next');

  let autoPlayId = 0;
  const step = () => track.scrollBy({left: track.clientWidth * 0.9, behavior: isReduced() ? 'auto' : 'smooth'});

  const startAuto = () => { if (isReduced()) return; stopAuto(); autoPlayId = window.setInterval(step, 3500); };
  const stopAuto = () => { if (autoPlayId) window.clearInterval(autoPlayId); };

  next?.addEventListener('click', step);
  prev?.addEventListener('click', () => track.scrollBy({left: -track.clientWidth * 0.9, behavior:'smooth'}));

  let isDown=false, startX=0, scrollLeft=0;
  const onDown = (e) => { isDown=true; startX=(e.touches? e.touches[0].pageX : e.pageX); scrollLeft=track.scrollLeft; track.classList.add('dragging'); stopAuto(); };
  const onMove = (e) => { if(!isDown) return; const x=(e.touches? e.touches[0].pageX : e.pageX); const walk=(x - startX); track.scrollLeft = scrollLeft - walk; };
  const onUp = () => { isDown=false; track.classList.remove('dragging'); startAuto(); };

  track.addEventListener('mousedown', onDown);
  track.addEventListener('touchstart', onDown, {passive:true});
  window.addEventListener('mousemove', onMove);
  window.addEventListener('touchmove', onMove, {passive:true});
  window.addEventListener('mouseup', onUp);
  window.addEventListener('touchend', onUp);

  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);

  // Keyboard support for carousel
  slider.setAttribute('tabindex','0');
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight'){ next?.click(); }
    if (e.key === 'ArrowLeft'){ prev?.click(); }
  });

  startAuto();
})();

// Signup modal & contact form
(function(){
  const modal = document.getElementById('signup');
  const openers = document.querySelectorAll('[data-open-signup]');
  const closeBtn = modal?.querySelector('.modal-close');
  const form = modal?.querySelector('#signup-form');
  let lastFocused = null;

  function open(){
    if(!modal) return;
    lastFocused = document.activeElement;
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    const first = modal.querySelector('input, select, textarea, button');
    first?.focus();
    setAriaHidden(true);
    track('modal_open');
  }
  function close(){
    if(!modal) return;
    modal.setAttribute('aria-hidden','true');
    document.body.style.overflow='';
    if (lastFocused && lastFocused.focus) lastFocused.focus();
    setAriaHidden(false);
  }
  openers.forEach(btn => btn.addEventListener('click', e => { e.preventDefault(); open(); }));
  closeBtn?.addEventListener('click', close);
  modal?.addEventListener('click', e => { if (e.target === modal) close(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // Focus trap inside modal
  modal?.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusables = modal.querySelectorAll('a,button,input,select,textarea,[tabindex]:not([tabindex="-1"])');
    const list = Array.from(focusables).filter(el => !el.hasAttribute('disabled'));
    if (list.length === 0) return;
    const first = list[0], last = list[list.length-1];
    if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  });

  function setError(id, msg){ const box = form?.querySelector(`.field-error[data-for="${id}"]`); if (box) box.textContent = msg || ''; }
  function validEmail(v){ return /.+@.+\..+/.test(v); }
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const name = (form.querySelector('#su-name')).value.trim();
    const email = (form.querySelector('#su-email')).value.trim();
    let ok = true;
    if (!name){ setError('su-name','Please enter your name'); ok=false; } else setError('su-name','');
    if (!validEmail(email)){ setError('su-email','Enter a valid email'); ok=false; } else setError('su-email','');
    if (!ok) return;
    // fake submission
    const success = form.querySelector('.form-success');
    success.hidden = false;
    track('signup_submit');
    setTimeout(() => { close(); success.hidden = true; form.reset(); }, 1200);
  });

  // Contact form
  const cForm = document.getElementById('contact-form');
  cForm?.addEventListener('submit', e => {
    e.preventDefault();
    const name = cForm.querySelector('#ct-name').value.trim();
    const email = cForm.querySelector('#ct-email').value.trim();
    const msg = cForm.querySelector('#ct-msg').value.trim();
    let ok=true;
    const setE = (id, m) => { const box = cForm.querySelector(`.field-error[data-for="${id}"]`); if(box) box.textContent=m||''; };
    if(!name){ setE('ct-name','Please enter your name'); ok=false; } else setE('ct-name','');
    if(!/.+@.+\..+/.test(email)){ setE('ct-email','Enter a valid email'); ok=false; } else setE('ct-email','');
    if(!msg){ setE('ct-msg','Please enter a message'); ok=false; } else setE('ct-msg','');
    if(!ok) return;
    const success = cForm.querySelector('.form-success');
    success.hidden = false;
    track('contact_submit');
    setTimeout(()=>{ success.hidden=true; cForm.reset(); }, 1200);
  });
})();

// Reduced-motion toggle control
(function(){
  const btn = document.getElementById('motion-toggle');
  if (!btn) return;
  const update = () => {
    const on = isReduced();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? 'Motion: Reduced' : 'Reduce motion';
  };
  update();
  btn.addEventListener('click', () => {
    const on = isReduced();
    localStorage.setItem(rmKey, on ? '0' : '1');
    applyReducedMotionClass();
    update();
  });
})();

function setAriaHidden(hidden){
  const main = document.querySelector('main');
  const header = document.querySelector('header');
  [main, header].forEach(el => el && el.setAttribute('aria-hidden', hidden ? 'true' : 'false'));
}

// Lightweight analytics stored locally
function track(event){
  try{
    const k = 'tp_analytics';
    const data = JSON.parse(localStorage.getItem(k) || '{}');
    data[event] = (data[event]||0)+1;
    data.last = new Date().toISOString();
    localStorage.setItem(k, JSON.stringify(data));
  }catch(e){ /* ignore */ }
}

// Animated particle background on canvas
(function(){
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = canvas.width = window.innerWidth;
  let h = canvas.height = window.innerHeight;
  window.addEventListener('resize', () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; });

  const particles = Array.from({length: 90}, () => ({
    x: Math.random()*w,
    y: Math.random()*h,
    vx: (Math.random()-.5)*0.3,
    vy: (Math.random()-.5)*0.3,
    r: Math.random()*1.8 + .4
  }));

  function tick(){
    ctx.clearRect(0,0,w,h);
    // gradient wash disabled when reduced motion
    if (!isReduced()){
      const g = ctx.createRadialGradient(w*0.8,h*0.2,50, w*0.8,h*0.2, w*0.9);
      g.addColorStop(0,'rgba(97,208,255,0.06)');
      g.addColorStop(1,'rgba(97,208,255,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0,0,w,h);
    }

    // links
    ctx.lineWidth = 0.6;
    for (let i=0;i<particles.length;i++){
      const p = particles[i];
      for (let j=i+1;j<particles.length;j++){
        const q = particles[j];
        const dx = p.x-q.x, dy=p.y-q.y; const d = Math.hypot(dx,dy);
        if (d < 110){
          const alpha = 1 - d/110;
          ctx.strokeStyle = `rgba(122,140,255,${alpha*0.25})`;
          ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
        }
      }
    }

    // dots
    for (const p of particles){
      if (!isReduced()){ p.x += p.vx; p.y += p.vy; }
      if (p.x<0||p.x>w) p.vx*=-1; if (p.y<0||p.y>h) p.vy*=-1;
      ctx.fillStyle = 'rgba(219,232,255,0.9)';
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  tick();
})();
