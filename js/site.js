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
      if (srcset) {next.sizes = '(max-width:900px) 100vw, 680px'; next.srcset = srcset;}
      next.src = src;
      try { await next.decode(); } catch { return; }
      if (id !== request) return;
      const previous = container.querySelector('img');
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
      ['fin-t0',scene.alt,'Финский','finskaya_sauna'],
      ['jap-3','Общий вид японского номера с зоной отдыха и джакузи','Японский','japan_sauna'],
      ['tur-5','Джакузи турецкого номера','Турецкий','turkish'],
      ['rus-4','Комната отдыха русского номера','Русский','russian_sauna']
    ];
    const sceneBox = scene.parentElement;
    const switchPhoto = photoSwitcher(sceneBox);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    setInterval(() => {
      if (document.hidden || reduced.matches || sceneBox.getBoundingClientRect().bottom <= 0) return;
      index = (index+1)%slides.length;
      const [src,alt] = slides[index];
      switchPhoto('img/' + src + '.webp',alt,null,() => {});
    }, 5000);
  }
})();

/* Фото и сравнение тарифов на главной */
document.querySelectorAll('.showroom').forEach(box => {
  const strip = box.querySelector('.strip');
  const count = strip.children.length;
  const output = box.querySelector('output');
  const index = () => Math.round(strip.scrollLeft / strip.clientWidth);
  strip.addEventListener('scroll', () => {
    const label = (index() + 1) + ' / ' + count;
    if (output.textContent !== label) output.textContent = label;
  }, {passive:true});
  box.querySelectorAll('button').forEach((button, n) => {
    button.onclick = () => {
      const next = (index() + (n ? 1 : -1) + count) % count;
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
  ['Днём','Вечером','Выходные'].forEach((label,i) => {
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
        return el.animate([{opacity},{opacity:0}],{duration:270,easing:'ease-in-out',fill:'forwards'});
      });
      Promise.all(fades.map(a => a.finished)).then(() => {
        if (id !== change) return;
        fades.forEach(a => a.cancel());
        render();
        fields.forEach(el => el.animate([{opacity:0},{opacity:1}],{duration:410,easing:'ease-in-out'}));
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
// Прибой. Смещаем участки гравюры по фазе двух встречных волн.
(async function shoreline() {
  const port = document.querySelector('.harbour');
  if (!port) return;
  const vessel = port.querySelector('.vessel');
  const tower = port.querySelector('.light');
  const layers = [...port.querySelectorAll('.sea')];
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const textures = await Promise.all([4,0,6,3,2,1,5].map(async id => {
    const img = new Image();
    img.src = 'img/sea'+id+'.webp';
    await img.decode();
    return img;
  })).catch(()=>null);
  if (!textures) return;
  let scaled, width, height, visible = false, frame, last = 0;
  const contexts = layers.map(c=>c.getContext('2d'));
  let harbourScale, anchor, halfHull;
  // Длинная зыбь, попутная ветровая волна и короткая встречная рябь.
  function swell(u,t,i) {
    const x=u*[.78,1,1.14,1.43][i];
    const group=Math.sin(.91*x-.31*t+1.6*i);
    const a=2.45*x-t+.58*group+.31*Math.sin(1.47*x-.58*t);
    const b=4.07*x-1.32*t+.77*Math.cos(.58*x+.24*t);
    const chop=Math.sin(8.13*x-1.92*t+.7*Math.sin(b));
    const level=(.7+.23*group)*Math.sin(a)+.41*Math.sin(b)+
      .24*Math.cos(3.47*x+1.19*t)+.14*chop+.06*Math.sin(14.1*x-2.57*t);
    return level-.18*(level*level-.52);
  }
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
  // На наветренных склонах пена повторяет реальный контур воды.
  function breakers(ctx,img,phase,i) {
    const rim=img.rim;
    const step=2/height;
    ctx.save();
    ctx.scale(height,height);
    ctx.lineCap='round';
    for(let j=2;j<rim.length-2;j++){
      const u=j*step;
      const strength=img.energy[j];
      if(strength<.1) continue;
      const ripple=Math.sin(32*u-8*phase)+.54*Math.sin(67*u+3*phase);
      const y=rim[j];
      ctx.globalAlpha=Math.min(.92,strength*(.78+.2*ripple));
      ctx.strokeStyle='#fff5d6';
      ctx.lineWidth=.012+.024*strength;
      ctx.beginPath();
      ctx.moveTo(u-step,rim[j-1]+.014);
      ctx.lineTo(u,y+.012+.008*ripple);
      ctx.stroke();
      if(strength<.4 || j%3!==0) continue;
      const f=phase*1.6+Math.sin(j*19+i)*1.3;
      const life=f-Math.floor(f);
      ctx.fillStyle='#fff2cf';
      ctx.globalAlpha=strength*(1-life);
      ctx.beginPath();
      ctx.arc(u+life*(.08+.07*ripple),y-.23*life*(1-life)*strength,.008+.005*Math.cos(j),0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  function draw(now) {
    const t = quiet.matches ? 0 : now/1000;
    const tide = quiet.matches ? 0 : Number(port.dataset.tide || 0);
    flock(t);
    // Follow the slope of the first foreground wave at the hull.
    const u = anchor / harbourScale;
    const phase = 8.4+t*1.46;
    const bow = swell(u-halfHull,phase,2);
    const stern = swell(u+halfHull,phase,2);
    const dy = harbourScale*(.053*(bow+stern)/2+.053);
    const roll = Math.atan2(.053*(stern-bow),2*halfHull);
    vessel.style.transform = 'translateY('+dy+'px) rotate('+roll+'rad)';
    contexts.forEach(ctx=>ctx.clearRect(0,0,width,height));
    scaled.forEach((img,i) => {
      const ctx = contexts[i<2 ? 0 : 1];
      const h = height * [.46,.62,.40,.32][i];
      const base = height * [.66,.745,.84,.97][i];
      const phase = i*4.2 + t*(.98+i*.24);
      const offset = img.period*[.18,.17,.46,.85][i]+height*(
        t*[-.16,-.37,-.51,.19][i]+.09*Math.sin(phase*.63)+tide*(i-1.6)*.16);
      for(let x=0;x<width;x+=2) {
        const u=x/height;
        const lift=swell(u,phase,i);
        const current=.064*Math.cos(3.4*u-1.18*phase+i)+.026*Math.cos(6.6*u-1.9*phase);
        const src=((x+offset+height*current)%img.period+img.period)%img.period;
        const y=base-h+lift*height*[.024,.039,.053,.041][i];
        ctx.drawImage(img,src,0,2,img.height,x,y,2,base-y);
        if(img.edge){
          const edge=img.edge[Math.floor(src)];
          img.rim[x/2]=(y+(base-y)*edge)/height;
          const gust=.54+.29*Math.sin(u*1.63-.77*phase)+.17*Math.sin(u*5.31+phase*1.7);
          img.energy[x/2]=Math.min(1,(-lift+.15)*gust)*(edge<.63?1:0);
        }
      }
      if(img.edge) breakers(ctx,img,phase,i);
    });
    layers[0].classList.add('ready');
  }
  function resize() {
    const ratio = Math.min(2,devicePixelRatio);
    skies.forEach(ctx=>{
      ctx.canvas.width = Math.round(tower.offsetWidth*ratio);
      ctx.canvas.height = Math.round(tower.offsetHeight*ratio);
      ctx.scale(ctx.canvas.width/920,ctx.canvas.height/368);
    });
    harbourScale = port.clientHeight;
    anchor = tower.offsetLeft - tower.offsetWidth*.315;
    halfHull = tower.offsetWidth*.047/harbourScale;
    width = Math.round(port.clientWidth*ratio);
    height = Math.round(port.clientHeight*ratio);
    layers.forEach(c=>{c.width=width;c.height=height;});
    // Масштаб гравюры зависит от высоты прибоя. На широком экране
    // соединяем несколько рисунков вместо растяжения одного по ширине.
    scaled = [[0,5],[1,4,3],[2,6,0],[3,5]].map((ids,i) => {
      const strip = document.createElement('canvas');
      const tile = Math.round(height*[10.4,8.9,8.1,7.2][i]);
      const overlap = Math.round(tile*.15);
      strip.period = (tile-overlap)*ids.length;
      strip.width = strip.period+4;
      strip.height = Math.ceil(height*[.46,.62,.40,.32][i]*1.4);
      const brush = strip.getContext('2d');
      brush.imageSmoothingQuality = 'high';
      const panel=document.createElement('canvas');
      panel.width=tile;
      panel.height=strip.height;
      const paint=panel.getContext('2d');
      paint.imageSmoothingQuality='high';
      const fade=paint.createLinearGradient(0,0,tile,0);
      fade.addColorStop(0,'transparent');
      fade.addColorStop(.8*overlap/tile,'black');
      fade.addColorStop(1-.8*overlap/tile,'black');
      fade.addColorStop(1,'transparent');
      for(let j=-1;j<ids.length;j++){
        paint.clearRect(0,0,tile,panel.height);
        paint.drawImage(textures[ids[(j+ids.length)%ids.length]],0,0,tile,panel.height);
        paint.globalCompositeOperation='destination-in';
        paint.fillStyle=fade;
        paint.fillRect(0,0,tile,panel.height);
        paint.globalCompositeOperation='source-over';
        brush.drawImage(panel,j*(tile-overlap),0);
      }
      brush.drawImage(strip,0,0,4,strip.height,strip.period,0,4,strip.height);
      if(i===1 || i===2){
        const pixels=brush.getImageData(0,0,strip.width,strip.height).data;
        strip.edge=new Float32Array(strip.width);
        strip.rim=new Float32Array(Math.ceil(width/2));
        strip.energy=new Float32Array(strip.rim.length);
        for(let x=0;x<strip.width;x++){
          let y=0;
          while(y<strip.height && pixels[4*(y*strip.width+x)+3]<124) y++;
          strip.edge[x]=y/strip.height;
        }
      }
      return strip;
    });
    draw(performance.now());
  }
  function animate(now) {
    if (now-last>=32) { draw(now); last=now; }
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (visible && !quiet.matches) frame=requestAnimationFrame(animate);
    else draw(0);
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
