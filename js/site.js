(function () {
  'use strict';

  /* шапка: линия при прокрутке, меню на телефоне */
  var top = document.querySelector('.top');
  if (top) {
    var onScroll = function () { top.classList.toggle('scrolled', window.scrollY > 8); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  }
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.querySelector('.nav');
  if (menuBtn && nav) {
    const mobile = matchMedia('(max-width:900px)');
    const close = nav.querySelector('.dismiss');
    const outside = document.querySelectorAll('main,footer,.dock,.top .wrap > :not(.nav)');
    function setMenu(open) {
      nav.classList.toggle('open',open);
      menuBtn.setAttribute('aria-expanded',String(open));
      document.documentElement.classList.toggle('menu-open',open);
      outside.forEach(el => {el.inert = open;});
      if (open) {
        nav.scrollTop = 0;
        close.focus({preventScroll:true});
      } else if (mobile.matches) menuBtn.focus({preventScroll:true});
    }
    menuBtn.onclick = () => setMenu(true);
    close.onclick = () => setMenu(false);
    nav.addEventListener('click', e => {
      if (e.target.closest('a') && nav.classList.contains('open')) setMenu(false);
    });
    nav.addEventListener('keydown', e => {
      if (!nav.classList.contains('open')) return;
      if (e.key === 'Escape') setMenu(false);
      if (e.key !== 'Tab') return;
      const last = nav.lastElementChild;
      if (e.shiftKey && document.activeElement === close) {e.preventDefault(); last.focus();}
      if (!e.shiftKey && document.activeElement === last) {e.preventDefault(); close.focus();}
    });
    mobile.addEventListener('change', () => {if (nav.classList.contains('open')) setMenu(false);});
    window.addEventListener('pageshow', () => {if (nav.classList.contains('open')) setMenu(false);});
  }

  /* Держим прошлый кадр до декодирования следующего, в том числе при быстрых кликах. */
  function photoSwitcher(container) {
    let request = 0;
    return async (src, alt, srcset, ready) => {
      const id = ++request;
      const next = new Image();
      next.alt = alt;
      if (srcset) {
        next.sizes = container.matches('.scenes') ? '(max-width:760px) max(518px, 144vw), max(960px, 71vw)' : '(max-width:900px) 100vw, 680px';
        next.srcset = srcset;
      }
      next.src = src;
      try { await next.decode(); } catch { return; }
      if (id !== request) return;
      const current = container.querySelector('img');
      const previous = current.closest('picture') || current;
      container.querySelectorAll('.leaving').forEach(image => image.remove());
      previous.classList.add('leaving');
      previous.setAttribute('aria-hidden','true');
      container.prepend(next);
      ready();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !previous.animate) {
        previous.remove();
        return;
      }
      const timing = {duration:container.matches(".scenes") ? 1350 : 720,easing:'cubic-bezier(.22,.68,.26,1)',fill:'forwards'};
      const fade = previous.animate([{opacity:1},{opacity:0}],timing);
      fade.onfinish = () => previous.remove();
      next.animate([{transform:'scale(1.055)'},{transform:'scale(1)'}],{...timing,fill:'none',duration:1050});
    };
  }
  /* галереи */
  document.querySelectorAll('.gallery').forEach(function (g) {
    const switchPhoto = photoSwitcher(g.querySelector('.gallery-main'));
    const buttons = g.querySelectorAll('.gallery-thumbs button');
    buttons.forEach(b => b.addEventListener('click', () => {
      switchPhoto(b.dataset.src,b.dataset.alt,b.dataset.srcset,() => {
        buttons.forEach(x => x.setAttribute('aria-current',String(x === b)));
      });
    }));
  });

  /* новогодние цены видны до 10 января включительно */
  document.querySelectorAll('[data-until]').forEach(function (el) {
    if (new Date() > new Date(el.dataset.until + 'T23:59:59')) el.hidden = true;
  });

  const dialog = document.querySelector('dialog');
  document.querySelectorAll('a[href="#book"]').forEach(link => link.addEventListener('click', e => {
    e.preventDefault();
    dialog.showModal();
  }));
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target === dialog && !dialog.matches(':hover')) dialog.close();
  });
  const scene = document.querySelector('.scenes img');
  if (scene) {
    const slides = [
      ['fin',scene.alt],
      ['jap','Общий вид японского номера с зоной отдыха и джакузи'],
      ['tur','Джакузи турецкого номера'],
      ['rus','Комната отдыха русского номера']
    ];
    const sceneBox = scene.closest('.scenes');
    const switchPhoto = photoSwitcher(sceneBox);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let pending = false;
    setInterval(async () => {
      if (pending || !sceneBox.querySelector('img').complete || document.hidden || reduced.matches || sceneBox.getBoundingClientRect().bottom <= 0) return;
      index = (index+1)%slides.length;
      const [src,alt] = slides[index];
      const light = matchMedia('(max-width:760px)').matches || navigator.connection?.saveData;
      const photo = 'img/hero-' + src + (light ? '-mobile.webp' : '.jpg');
      const sizes = !light && src === 'jap' ? photo+' 1178w, img/jap-3.webp 1600w' : null;
      pending = true;
      try { await switchPhoto(photo,alt,sizes,() => {}); }
      finally { pending = false; }
    }, 4500);
  }
})();

/* Фото и сравнение тарифов на главной */
document.querySelectorAll('.showroom').forEach(box => {
  const strip = box.querySelector('.strip');
  const count = strip.children.length;
  const output = box.querySelector('output');
  const index = () => Math.round(strip.scrollLeft / strip.clientWidth);
  // Браузер считает соседние кадры в горизонтальной ленте видимыми заранее.
  function load(n) {
    const img = strip.children[(n + count) % count];
    if (!img?.dataset.src) return;
    img.loading = 'eager';
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
  function nearby(){
    const n=index();
    load(n-1);
    load(n+1);
  }
  box.addEventListener('pointerenter',nearby,{once:true});
  box.addEventListener('touchstart',nearby,{passive:true});
  box.addEventListener('focusin',nearby);
  strip.addEventListener('scroll', () => {
    load(index());
    nearby();
    const label = (index() + 1) + ' / ' + count;
    if (output.textContent !== label) output.textContent = label;
  }, {passive:true});
  box.querySelectorAll('button').forEach((button, n) => {
    button.onclick = () => {
      const next = (index() + (n ? 1 : -1) + count) % count;
      load(next);
      strip.scrollTo({left:next * strip.clientWidth, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    };
  });
});

const welcome = document.querySelector('.welcome');
function swipePhotos(container, step) {
  let start;
  container.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  container.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy)*2)) step(dx < 0 ? 1 : -1);
    start = null;
  }, {passive:true});
}
document.querySelectorAll('.gallery').forEach(gallery => {
  const tabs = [...gallery.querySelectorAll('.gallery-thumbs button')];
  let selected = Math.max(0,tabs.findIndex(tab => tab.getAttribute('aria-current') === 'true'));
  tabs.forEach((tab,i) => tab.addEventListener('click',() => selected = i));
  if (tabs.length) swipePhotos(gallery.querySelector('.gallery-main'), dir => tabs[(selected+dir+tabs.length)%tabs.length].click());
});

const rates = document.querySelector('.home .rates');
if (rates) {
  const rooms = [...rates.querySelectorAll('details')];
  const periods = document.createElement('div');
  periods.className = 'periods';
  periods.setAttribute('role','group');
  periods.setAttribute('aria-label','Время посещения');
  const table = document.createElement('table');
  table.className = 'prices';
  table.setAttribute('aria-live','polite');
  const caption = table.createCaption();
  const values = rooms.map(room => {
    const row = table.insertRow();
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = room.querySelector('summary').textContent;
    row.append(name);
    return row.insertCell();
  });
  let change = 0;
  const fields = [caption,...values];
  ['Днём','Вечером','Выходные','Праздники'].forEach((label,i) => {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.onclick = () => {
      for (const other of periods.children) other.setAttribute('aria-pressed',String(other === btn));
      if (rates.dataset.time === String(i)) return;
      const instant = rates.dataset.time == null || matchMedia('(prefers-reduced-motion: reduce)').matches || !caption.animate;
      rates.dataset.time = i;
      const id = ++change;
      const render = () => {
        caption.textContent = rooms[0].querySelectorAll('th')[i].textContent;
        rooms.forEach((room,j) => values[j].textContent = room.querySelectorAll('td')[i].textContent);
      };
      if (instant) { render(); return; }
      const fades = fields.map(el => {
        const opacity = getComputedStyle(el).opacity;
        el.getAnimations().forEach(a => a.cancel());
        return el.animate([{opacity},{opacity:0}],{duration:210,easing:'ease-in-out',fill:'forwards'});
      });
      Promise.all(fades.map(a => a.finished)).then(() => {
        if (id !== change) return;
        fades.forEach(a => a.cancel());
        render();
        fields.forEach(el => el.animate([{opacity:0},{opacity:1}],{duration:320,easing:'ease-in-out'}));
      }, () => {});
    };
    periods.append(btn);
  });
  periods.firstChild.click();
  rooms.forEach(room => room.remove());
  rates.querySelector('h2').after(periods,table);
}

/* Появление при прокрутке не скрывает содержимое при отключённом JS. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!Element.prototype.animate) return;
  const easing = 'cubic-bezier(.19,.8,.24,1)';
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      let delay = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        observer.unobserve(el);
        if (reduced.matches || el.matches(':focus-within') || entry.boundingClientRect.bottom < 40) continue;
        el.animate([{opacity:0},{opacity:1}],
          {duration:830,delay,fill:'backwards',easing});
        delay = Math.min(delay + 65,180);
      }
    });
    document.querySelectorAll('.room-title,.suite,.rates h2,.rates .prices,.ny-grid>*,.offer,.booking,.gym-teaser>*,#kontakty .section-head,.directions,.gallery,.facts,.about,.facilities>div,.tag,.fine,.foot .wrap').forEach(el => observer.observe(el));
  }
  document.querySelectorAll('details.more').forEach(box => {
    let animation;
    box.querySelector('summary').addEventListener('click',e => {
      if (reduced.matches) return;
      e.preventDefault();
      const branch = box.closest('#skidki')?.querySelector('.sprig');
      if (branch) branch.animate([0,-6,3,-2,1,0].map(deg => ({transform:'rotate('+deg+'deg)',easing:'ease-in-out'})),
        {duration:1850,easing:'linear',composite:'replace',iterations:1});
      box.classList.toggle('closing',animation ? !box.classList.contains('closing') : box.open);
      if (animation) {animation.reverse(); return;}
      const start = box.offsetHeight;
      const opening = !box.open;
      box.open = !box.open;
      const end = box.offsetHeight;
      box.open = true;
      box.style.overflow = 'hidden';
      animation = box.animate([{height:start+'px'},{height:end+'px'}],{duration:670,easing:"cubic-bezier(.32,0,.17,1)"});
      animation.onfinish = () => {
        box.open = animation.playbackRate > 0 ? opening : !opening;
        box.classList.remove('closing');
        box.style.overflow = '';
        animation = null;
      };
    });
  });
  if (!welcome) return;
  const scenes = welcome.querySelector('.scenes');
  const harbour = welcome.querySelector('.harbour');
  let scheduled = false;
  let inView = true;
  function paint() {
    scheduled = false;
    const progress = Math.min(1,Math.max(0,scrollY / welcome.offsetHeight));
    if (progress === 1 && !inView) return;
    inView = progress < 1;
    scenes.style.setProperty('--drift',reduced.matches ? '0px' : (progress*32)+'px');
    harbour.dataset.tide = reduced.matches ? 0 : progress;
  }
  function queue() {
    if (!scheduled) {scheduled = true; requestAnimationFrame(paint);}
  }
  window.addEventListener('scroll',queue,{passive:true});
  reduced.addEventListener?.('change',queue);
  queue();
})();

const term = document.querySelector('.term');
if (term) {
  const tables = [...document.querySelectorAll('.memberships table')];
  tables.forEach((table,i) => {
    const button = document.createElement('button');
    button.textContent = table.caption.textContent;
    button.onclick = () => {
      term.style.setProperty('--offset', (i*100)+'%');
      tables.forEach((el,j) => {
        el.hidden = i !== j;
        term.children[j].setAttribute('aria-pressed',String(i === j));
      });
    };
    term.append(button);
  });
  term.firstChild.click();
  term.hidden = false;
  term.closest('section').classList.add('interactive');
}
// Поверхность моря и кораблик используют одну сетку высот.
(function shoreline() {
  const port = document.querySelector('.harbour');
  if (!port) return;
  const vessel = port.querySelector('.vessel');
  const tower = port.querySelector('.light');
  const layers = [...port.querySelectorAll('.sea')];
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, visible = false, frame, last = 0;
  const contexts = layers.map(c=>c.getContext('2d'));
  let harbourScale, anchor, halfHull, waterline;
  // Проекция крыла с подвижным запястьем и запаздывающими маховыми перьями.
  const skies = [...tower.querySelectorAll('.gulls')].map(c=>c.getContext('2d'));
  function gull(ctx,a,t,i) {
    const side=Math.sin(a), front=Math.cos(a);
    const bank=.32+.12*Math.sin(a*2+i)+.09*Math.sin(t*1.1+i);
    const beat=t*(12.2+i*.74)+i*2.7;
    const effort=Math.pow(.5+.5*Math.sin(t*(1.55+i*.19)+i*4),3);
    const lift=effort*Math.sin(beat);
    const tip=effort*Math.sin(beat-.86);
    const scale=.99+.16*side-.045*i;
    ctx.save();
    ctx.translate(460+(188+48*i)*front,143+31*i+side*35+16*Math.sin(2*a+i)+6*Math.sin(t*1.48+i)+lift*1.7);
    ctx.scale(scale,scale);
    ctx.rotate(.1*Math.sin(a*2+i));
    ctx.lineJoin='round';
    ctx.lineWidth=1.1;
    ctx.strokeStyle='#6b4126';
    function wing(d) {
      // Сгиб и разворот кончиков при обратном взмахе.
      const bend=8+10*lift;
      const end=5+11*lift+13*tip;
      const span=39-6*lift*lift-3*tip*tip;
      const P=(r,f,h)=>[d*r*front-f*side,side*d*r*bank+front*f*.24-h];
      const wrist=P(18,6,bend), point=P(span,-9,end);
      const tint=ctx.createLinearGradient(0,0,...point);
      tint.addColorStop(0,'#c38b4f');
      tint.addColorStop(.4,d*side>0?'#fff5cd':'#edc78d');
      tint.addColorStop(.73,'#dfad69');
      tint.addColorStop(1,'#87512b');
      ctx.fillStyle=tint;
      ctx.beginPath();
      ctx.moveTo(...P(1,5,1));
      ctx.quadraticCurveTo(...P(10,8,bend*.77+1),...wrist);
      ctx.quadraticCurveTo(...P(28,3,(bend+end)*.5+3),...point);
      ctx.lineTo(...P(span-7,-7,end*.8+bend*.2));
      ctx.lineTo(...P(span-3,-10,end*.88+bend*.12-1));
      ctx.quadraticCurveTo(...P(26,-6,(bend+end)*.5-2),...P(16,-5,bend-5));
      ctx.quadraticCurveTo(...P(9,-9,bend*.43-3),...P(0,-5,-2));
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(...P(1,5,1));
      ctx.quadraticCurveTo(...P(10,8,bend*.77+1),...wrist);
      ctx.quadraticCurveTo(...P(28,3,(bend+end)*.5+3),...point);
      ctx.strokeStyle='#ffeec0';
      ctx.stroke();
      ctx.strokeStyle='#6b4126';
    }
    const facing=side>0?-1:1;
    wing(facing);
    ctx.save();
    ctx.scale(facing*(.27+.73*Math.abs(side)),1);
    ctx.beginPath();
    ctx.moveTo(-8,-1);
    ctx.lineTo(-19,-3);
    ctx.lineTo(-16,2);
    ctx.lineTo(-7,2);
    ctx.bezierCurveTo(2,7,8,4,11,0);
    ctx.lineTo(17,-1);
    ctx.lineTo(12,-2.5);
    ctx.quadraticCurveTo(10,-6,6,-3);
    ctx.quadraticCurveTo(2,-4,-8,-1);
    ctx.fillStyle='#ffedbe';
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle='#57341e';
    ctx.fillRect(9,-2.9,1.5,1.5);
    ctx.restore();
    wing(-facing);
    ctx.restore();
  }
  function flock(t) {
    for(const sky of skies) sky.clearRect(0,0,920,368);
    for(let i=0;i<3;i++) {
      const a=t*[.49,.38,.43][i]+[3.55,.27,1.04][i]+.1*Math.sin(.94*t+i);
      gull(skies[Math.sin(a)>0?1:0],a,t,i);
    }
  }
  // Трохоидальные волны. Единица длины — высота полосы моря.
  // В каждой полосе волны разной длины идут с разной фазовой скоростью.
  const bands = [
    // уровень, амплитуда, частота в пространстве, цвет глубины
    [.38,.054,1.29,'#98734e'], [.428,.097,.96,'#89613a'],
    [.545,.089,1.08,'#825931'], [.68,.068,1.39,'#926940'],
    [.8,.057,1.86,'#99724c']
  ].map(([level,amp,k,ink],i)=>({
    level,amp,k,ink,
    modes:[ [2.41,.94,1], [3.98,.49,1], [3.13,.37,-1], [6.91,.24,1],
      [10.6,.128,-1], [16.12,.084,1], [26.3,.037,1], [39.7,.018,-1], [1.32,.26,1], [2.05,.23,1] ]
      .map(([freq,weight,dir],j)=>{
        const wave=freq*k*(1+.115*Math.sin(i*12+j*4));
        return {wave,weight,omega:dir*Math.sqrt(1.94*wave),seed:5.7*j*j+3.86*i*(j+1)};
      })
  }));
  function surface(b,t,drift,dt) {
    const {x,y,foam,grain,amp,level,step}=b;
    const decay=dt ? Math.exp(-dt*2.35) : 0;
    for(const mode of b.modes) mode.phase=mode.seed-mode.omega*t+drift*mode.wave;
    for(let n=0;n<x.length;n++){
      const u=n*step-.65;
      let z=0, push=0, compression=0;
      for(const m of b.modes){
        const a=u*m.wave+m.phase;
        const lift=m.weight*Math.cos(a);
        z+=lift;
        push-=m.weight*Math.sin(a);
        compression+=lift*m.wave;
      }
      // Группы ветровых волн с тихими промежутками движутся медленнее гребней.
      const envelope=.97+.14*Math.sin(.84*u-.39*t+b.k*4)+.09*Math.cos(1.23*u-.5*t+level*14);
      z*=envelope;
      push*=envelope;
      // Крутой передний склон, более пологая подошва, короткий обвал на вершине.
      const crest=Math.max(0,z-.53);
      const steep=Math.min(1,Math.max(0,amp*compression*envelope-.265+crest*.52));
      x[n]=u+amp*(push*.58+crest*crest*.29);
      y[n]=level-amp*(z+.12*(z*z-.85))+.032*steep*steep;
      foam[n]=steep;
      // Пена оседает на воде и ещё немного видна после прохода гребня.
      b.wake[n]=Math.max(steep*steep,b.wake[n]*decay);
      grain[n]=Math.sin(34*u+z*2-t*2.5)+.53*Math.cos(71*u-4.8*t+push);
    }
  }
  function elevation(b,u){
    let n=Math.max(0,Math.floor((u+.65)/b.step));
    while(n && b.x[n]>u)n--;
    while(n<b.x.length-2 && b.x[n+1]<u)n++;
    const f=(u-b.x[n])/Math.max(.00001,b.x[n+1]-b.x[n]);
    return b.y[n]+f*(b.y[n+1]-b.y[n]);
  }
  // Вертикальная качка и дифферент имеют разную инерцию.
  const hull={y:0,vy:0,angle:0,spin:0};
  function sail(b,dt){
    const u=anchor/harbourScale;
    const left=elevation(b,u-halfHull), right=elevation(b,u+halfHull);
    const mid=elevation(b,u);
    const a=elevation(b,u-halfHull*.48), c=elevation(b,u+halfHull*.48);
    const target=(left+right+2*(a+c)+3*mid)/9-waterline-.029;
    const angle=.25*Math.tanh((right-left+c-a)/(2.65*halfHull*.25));
    if(!dt) Object.assign(hull,{y:target,vy:0,angle,spin:0});
    for(let remaining=dt;remaining>0;remaining-=.01){
      const h=Math.min(.01,remaining);
      hull.vy+=h*((target-hull.y)*132-16*hull.vy);
      hull.spin+=h*((angle-hull.angle)*81-11*hull.spin);
      hull.y+=h*hull.vy;
      hull.angle+=h*hull.spin;
    }
    vessel.style.transform='translateY('+hull.y*harbourScale+'px) rotate('+hull.angle+'rad)';
  }
  // Узкие отражения на ряби. Ширина блика непрерывно сходит на нет.
  function ripples(ctx,b,t,span){
    const {x,y,grain,glint,wake,edge,level}=b;
    const end=x.length-span;
    for(let k=0;k<4;k++){
      const depth=.028+k*.043;
      const phase=t*(1.9+.38*k)+k*4.7+level*13;
      ctx.beginPath();
      for(let j=span;j<end;j++){
        const u=x[j];
        const r=Math.sin(u*(10+k*1.6)-phase+grain[j]*.25);
        const wind=.5+.5*Math.cos(u*5.7+phase*.57+k);
        const shine=Math.max(0,.35+.42*r+.52*wind-.48*glint[j]);
        const film=k===0 ? wake[j]*(.038+.013*grain[j]) : 0;
        const w=.026*shine*shine+film;
        const line=y[j]+depth+(level-y[j])*k*.13+.014*r+.006*grain[j];
        ctx.lineTo(u,line);
        edge[j]=line+w;
      }
      for(let j=end-1;j>=span;j--)ctx.lineTo(x[j],edge[j]);
      ctx.closePath();
      ctx.fillStyle=k===0?'#fff5d5ad':k===2?'#ffe9b782':'#63371559';
      ctx.fill();
    }
  }
  // Свет плавно затухает от гребня к основанию волны.
  function water(ctx,b,t){
    const {x,y,level,grain,foam}=b;
    const count=x.length;
    ctx.beginPath();
    ctx.moveTo(x[0],1.1);
    for(let j=0;j<count;j++)ctx.lineTo(x[j],y[j]);
    ctx.lineTo(x[count-1],1.1);
    ctx.closePath();
    ctx.fillStyle=b.shade;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Непрерывная полоса света с меняющейся шириной вдоль склона.
    const span=Math.max(2,Math.round(.13/b.step));
    for(let j=span;j<count-span;j++){
      const slope=(y[j+span]-y[j-span])/(2*span*b.step);
      b.glint[j]=.5+.34*Math.tanh(2.4*slope)+.16*Math.sin(x[j]*5-t*1.6);
    }
    for(let l=5;l>0;l--){
      ctx.beginPath();
      ctx.moveTo(x[span],-.5);
      for(let j=span;j<count-span;j++){
        const depth=l*(.009+.021*b.glint[j]);
        ctx.lineTo(x[j],y[j]+depth);
      }
      ctx.lineTo(x[count-span-1],-.5);
      ctx.closePath();
      ctx.fillStyle=l===1?'#fff0c644':'#ffe6b31e';
      ctx.fill();
    }
    ripples(ctx,b,t,span);
    ctx.restore();
    // Мягкая кромка с пеной только на переломе волны.
    ctx.beginPath();
    for(let j=0;j<count;j++)ctx.lineTo(x[j],y[j]+grain[j]*(.003+.006*foam[j]));
    ctx.strokeStyle='#ffedbf88';
    ctx.lineWidth=.012;
    ctx.stroke();
    ctx.beginPath();
    for(let j=0;j<count;j++){
      const e=foam[j]*foam[j];
      ctx.lineTo(x[j]+.082*e,y[j]-e*(.024+.012*grain[j]));
    }
    for(let j=count-1;j>=0;j--)ctx.lineTo(x[j],y[j]+.019*foam[j]);
    ctx.closePath();
    ctx.fillStyle='#fff4d5ba';
    ctx.fill();
  }
  const drops=[];
  function spray(ctx,b,dt){
    if(dt){
      for(let j=2;j<b.x.length-2;j+=2){
        const e=b.foam[j];
        if(e<.56 || drops.length>=220 || Math.random()>dt*4*e)continue;
        drops.push({x:b.x[j],y:b.y[j]-.016,vx:.18+Math.random()*.61,
          vy:-e*(.32+.59*Math.random()),r:.005+.01*Math.random(),age:0});
      }
    }
    ctx.fillStyle='#ffedc8';
    for(let j=drops.length-1;j>=0;j--){
      const d=drops[j];
      d.age+=dt;
      d.vy+=dt*3.4;
      d.x+=d.vx*dt;
      d.y+=d.vy*dt;
      if(d.age>.48 || d.y>elevation(b,d.x)){drops.splice(j,1);continue;}
      ctx.globalAlpha=.88*(1-d.age/.48);
      ctx.beginPath();
      ctx.arc(d.x,d.y,d.r,0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  // Прибой у двух выступов скалы. Удар возможен только на подъёме воды.
  const rocks=[-1,1].map(side=>({side,drops:[]}));
  function shoreBreak(ctx,b,t,dt){
    for(const rock of rocks){
      const {x,side,drops}=rock;
      const y=elevation(b,x);
      if(!dt){
        rock.age=2;
        drops.length=0;
      } else {
        rock.age+=dt;
        const rise=(rock.prev-y)/dt;
        if(rock.age>1.8 && rock.prev>=.455 && y<.455 && rise>.1){
          rock.age=0;
          rock.force=Math.min(1,.55+rise*.85);
          for(let n=0;n<6;n++){
            drops.push({x,y,vx:side*(Math.random()*.92-.25),
              vy:-(.68+Math.random()*.66)*rock.force,r:.009+Math.random()*.009});
          }
        }
      }
      rock.prev=y;
      const age=rock.age;
      if(age>=1.15)continue;
      const strength=rock.force*Math.min(1,age*10)*(1-age/1.15);
      ctx.fillStyle='#fff4d5';
      ctx.globalAlpha=.84*strength;
      // Тонкий слой пены стекает обратно и растягивается вдоль гребня.
      ctx.beginPath();
      const reach=.14+age*.38;
      for(let j=0;j<=24;j++){
        const u=j/24, px=x+side*(u-.32)*reach;
        const curl=Math.sin(Math.PI*u)*(.042+.018*Math.sin(22*u-9*t)+.12*Math.exp(-age*7));
        ctx.lineTo(px,elevation(b,px)-curl*strength);
      }
      for(let j=24;j>=0;j--){
        const px=x+side*(j/24-.32)*reach;
        ctx.lineTo(px,elevation(b,px)+.024);
      }
      ctx.fill();
      for(let j=drops.length-1;j>=0;j--){
        const d=drops[j];
        d.x+=d.vx*dt;
        d.y+=d.vy*dt+1.95*dt*dt;
        d.vy+=3.9*dt;
        if(d.y>=elevation(b,d.x)){drops.splice(j,1);continue;}
        ctx.globalAlpha=.92*Math.max(0,1-age*1.35);
        ctx.beginPath();
        ctx.arc(d.x,d.y,d.r,0,Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha=1;
    }
  }
  function draw(now){
    const t=quiet.matches?0:now/1000;
    const dt=!quiet.matches && last && now>last ? Math.min(.09,(now-last)/1000) : 0;
    const tide=quiet.matches?0:Number(port.dataset.tide||0);
    flock(t);
    contexts.forEach(ctx=>ctx.clearRect(0,0,width/height,1));
    bands.forEach((b,i)=>{
      const ctx=contexts[i<2?0:1];
      surface(b,t,tide*(i-1.6)*.16,dt);
      if(i===2)sail(b,dt);
      water(ctx,b,t);
      if(i===1)spray(ctx,b,dt);
      if(i===2)shoreBreak(ctx,b,t,dt);
    });
    layers[0].classList.add('ready');
  }
  function resize() {
    const ratio = Math.min(2,Math.max(1.5,devicePixelRatio));
    skies.forEach(ctx=>{
      ctx.canvas.width = Math.round(tower.offsetWidth*ratio);
      ctx.canvas.height = Math.round(tower.offsetHeight*ratio);
      ctx.scale(ctx.canvas.width/920,ctx.canvas.height/368);
    });
    harbourScale = port.clientHeight;
    anchor = tower.offsetLeft - tower.offsetWidth*.315;
    for(const rock of rocks)rock.x=(tower.offsetLeft+rock.side*tower.offsetWidth*.207)/harbourScale;
    halfHull = tower.offsetWidth*.047/harbourScale;
    width = Math.round(port.clientWidth*ratio);
    height = Math.round(port.clientHeight*ratio);
    layers.forEach(c=>{c.width=width;c.height=height;});
    waterline=(tower.offsetTop+tower.offsetHeight*.86)/harbourScale;
    drops.length=0;
    contexts.forEach(ctx=>{
      ctx.scale(height,height);
      ctx.lineJoin='round';
      ctx.lineCap='round';
    });
    bands.forEach((b,i)=>{
      b.step=1.45/harbourScale;
      const count=Math.ceil((width/height+1.3)/b.step)+1;
      for(const key of ['x','y','foam','grain','glint','wake','edge']) b[key]=new Float32Array(count);
      const ctx=contexts[i<2?0:1];
      b.shade=ctx.createLinearGradient(0,b.level-b.amp*2,0,b.level+b.amp*1.6);
      b.shade.addColorStop(0,'#fff0c3');
      b.shade.addColorStop(.23,'#f2cd91');
      b.shade.addColorStop(.74,b.ink);
      b.shade.addColorStop(1,'#c69655');
    });
    last=0;
    draw(performance.now());
  }
  function animate(now) {
    if (!visible || quiet.matches) { update(); return; }
    if (now-last>=15) { draw(now); last=now; }
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (visible && !quiet.matches) frame=requestAnimationFrame(animate);
    else { last=0; drops.length=0; draw(0); }
  }
  resize();
  new ResizeObserver(resize).observe(port);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(port);
  quiet.addEventListener('change',update);
})();
// Просмотр фотографий номера и зала.
(() => {
  const tiles = [...document.querySelectorAll('.gallery-thumbs button, .gym-list button')];
  if (!tiles.length) return;
  const main = document.querySelector('.gallery-main');
  const mosaic = document.querySelector('.photo-strip');
  const lightbox = document.createElement('dialog');
  lightbox.className = 'viewbox';
  lightbox.setAttribute('aria-label','Просмотр фотографий');
  const arrows = '<div class="turn"><button aria-label="Предыдущее фото">‹</button><output></output><button aria-label="Следующее фото">›</button></div>';
  lightbox.innerHTML = '<button class="dismiss-media" aria-label="Закрыть">×</button><img alt="">'+arrows;
  document.body.append(lightbox);
  const image = lightbox.querySelector('img');
  let current = 0;
  function show(n) {
    current = (n+tiles.length)%tiles.length;
    const tile = tiles[current];
    if (lightbox.open) {
      image.src = tile.dataset.src;
      image.alt = tile.dataset.alt;
      lightbox.querySelector('output').textContent = (current+1)+' / '+tiles.length;
    }
  }
  function enlarge(n) {
    lightbox.showModal();
    show(n);
  }
  function controls(box, step) {
    box.querySelectorAll('.turn button').forEach((btn,i)=>btn.onclick=()=>step(i?1:-1));
    box.addEventListener('keydown',e=>{
      if (['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault();
        step(e.key==='ArrowRight'?1:-1);
      }
    });
  }
  const step = d => show(current+d);
  controls(lightbox,step);
  swipePhotos(image,step);
  lightbox.querySelector('button').onclick = () => lightbox.close();
  lightbox.onclick = e => { if (e.target===lightbox) lightbox.close(); };
  lightbox.onclose = () => { if(main) tiles[current].click(); };
  if (main) {
    main.insertAdjacentHTML('beforeend','<button class="expand" aria-label="Открыть фото на весь экран"></button>'+arrows);
    main.querySelector('.expand').onclick = () => enlarge(current);
    main.querySelector('output').textContent = '1 / '+tiles.length;
    const rail = tiles[0].parentNode;
    tiles.forEach((tile,n)=>tile.addEventListener('click',()=>{
      current=n;
      main.querySelector('output').textContent = (n+1)+' / '+tiles.length;
      const x = tile.getBoundingClientRect().left - rail.getBoundingClientRect().left;
      rail.scrollTo({left:rail.scrollLeft+x-(rail.clientWidth-tile.clientWidth)/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }));
    controls(main,d=>tiles[(current+d+tiles.length)%tiles.length].click());
  } else if (mosaic) {
    mosaic.querySelectorAll('img').forEach((img,n)=>{
      const btn=document.createElement('button');
      img.replaceWith(btn);
      btn.append(img);
      btn.onclick=()=>enlarge(n);
    });
    mosaic.firstElementChild.insertAdjacentHTML('beforeend','<span>Все фото · '+tiles.length+'</span>');
  }
})();

// Один плеер на страницу. До нажатия у него нет источника.
(() => {
  const links = document.querySelectorAll('a.reel');
  if (!links.length) return;
  const player = document.createElement('dialog');
  player.className = 'viewbox cinema';
  player.innerHTML = '<button class="dismiss-media" aria-label="Закрыть видео">×</button><video controls playsinline preload="none"></video>';
  document.body.append(player);
  const clip = player.querySelector('video');
  links.forEach(link=>link.addEventListener('click', event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const label = link.getAttribute('aria-label');
    player.setAttribute('aria-label',label);
    clip.setAttribute('aria-label',label);
    clip.src = link.href;
    player.showModal();
    clip.play().catch(()=>{ /* встроенная кнопка воспроизведения остаётся доступной */ });
  }));
  player.querySelector('button').onclick=()=>player.close();
  player.onclick = event=>{ if(event.target===player) player.close(); };
  player.onclose = () => {
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
  };
})();

// Если Яндекс недоступен, оставляем схему и ссылку на карты.
const mapPreview = document.querySelector('.map-preview');
if (mapPreview) {
  const loadMap = new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const src = mapPreview.dataset.map;
    try {
      await fetch(src, {method:'HEAD', mode:'no-cors', credentials:'omit'});
    } catch { return; }
    const map = document.createElement('iframe');
    map.title = 'Александрия на карте Новосибирска, ул. Дмитрия Донского, 26/1';
    map.allowFullscreen = true;
    map.src = src;
    mapPreview.replaceChildren(map);
  }, {rootMargin:'500px'});
  loadMap.observe(mapPreview);
}
