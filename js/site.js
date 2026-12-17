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
  const textures = await Promise.all([4,0,6,3].map(async id => {
    const img = new Image();
    img.src = 'img/sea'+id+'.webp';
    await img.decode();
    return img;
  })).catch(()=>null);
  if (!textures) return;
  let scaled, width, height, visible = false, frame, last = 0;
  const contexts = layers.map(c=>c.getContext('2d'));
  let harbourScale, anchor, halfHull;
  function swell(u,phase) {
    return Math.sin(u*2.35-phase)+.36*Math.sin(u*4.4-phase*1.38)+.23*Math.sin(u*3.1+phase*.93)+.11*Math.sin(u*8.6-phase*2);
  }
  // Дальний полукруг полёта проходит за башней, ближний — перед ней.
  const skies = [...tower.querySelectorAll('.gulls')].map(c=>c.getContext('2d'));
  function flock(t) {
    for (const sky of skies) sky.clearRect(0,0,920,368);
    for (let i=0;i<3;i++) {
      const a = t*[.43,.34,.39][i] + [3.55,.27,1.04][i];
      const depth = Math.sin(a);
      const sky = skies[depth>0 ? 1 : 0];
      const flap = Math.sin(6.4*t+i*3)*Math.pow(.5+.5*Math.cos(t*1.6+i*4),2);
      const size = .88+.18*depth-.045*i;
      sky.save();
      sky.translate(460+(176+38*i)*Math.cos(a),154+i*29+depth*39+12*Math.sin(a*3+i)-flap*2);
      sky.rotate(.24*Math.cos(a)+.11*Math.sin(t*1.7+i));
      sky.scale(size,size);
      sky.fillStyle = '#e5b974';
      sky.strokeStyle = '#683d21';
      sky.lineWidth = 1.4;
      for (const side of [-1,1]) {
        const rise = 13+flap*18+side*3*Math.sin(a);
        sky.beginPath();
        sky.moveTo(0,2);
        sky.quadraticCurveTo(side*13,-rise-6,side*33,-rise+3);
        sky.quadraticCurveTo(side*16,-rise,0,7);
        sky.fill();
        sky.stroke();
        sky.strokeStyle='#ffedbd';
        sky.beginPath();
        sky.moveTo(0,2);
        sky.quadraticCurveTo(side*13,-rise-6,side*32,-rise+3);
        sky.stroke();
        sky.strokeStyle='#683d21';
      }
      sky.restore();
    }
  }
  // Пена следует за непрозрачным краем гравюры, а не за условной ватерлинией.
  function breakers(ctx,img,phase,unit,offset,base,h,i) {
    const k=2.35;
    for(let n=Math.floor(-phase/(2*Math.PI))-1;;n++){
      const u=(phase-Math.PI/2+n*2*Math.PI)/k;
      const x=u*height;
      if(x>width+height) break;
      if(x<-height) continue;
      const chop = Math.sin(9*u-2.6*phase)*Math.cos(3.1*u+phase*.6);
      const edge=img.edge[Math.round((x+offset+.033*height*chop)*unit)];
      if(edge==null || edge>.68) continue;
      const burst=.5+.5*Math.sin(phase*2.7+n*7.9+i);
      const lift=.91*swell(u,phase)+.14*chop;
      const y=base-(1-edge)*(h-height*lift*(i===2 ? .053 : .039));
      const size=.79+.23*Math.cos(n*13.97+i*2);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(height*size*(.6+.47*burst),height*(.4+.68*burst));
      ctx.globalAlpha=.08+.72*burst;
      const lace=ctx.createLinearGradient(-.38,.1,.06,-.04);
      lace.addColorStop(0,'#ffefcc00');
      lace.addColorStop(1,'#fff4d6');
      ctx.fillStyle=lace;
      ctx.beginPath();
      ctx.moveTo(-.52,.096);
      ctx.bezierCurveTo(-.25,.09,-.09,-.13,.07,-.066);
      ctx.quadraticCurveTo(.17,-.036,.12,.028);
      ctx.quadraticCurveTo(.09,-.04,.012,.014);
      ctx.bezierCurveTo(-.08,.085,-.33,.12,-.52,.096);
      ctx.fill();
      ctx.strokeStyle='#fff3cf';
      ctx.lineWidth=.016;
      ctx.beginPath();
      ctx.moveTo(-.39,.14);
      ctx.bezierCurveTo(-.17,.13,-.06,.006,.02,.036);
      ctx.quadraticCurveTo(.1,.081,.19,.046);
      ctx.stroke();
      for(let j=0;j<8;j++){
        const cycle=phase*.87+j*.381+n*17.27;
        const f=cycle-Math.floor(cycle);
        ctx.globalAlpha=burst*(1-f);
        ctx.beginPath();
        ctx.arc(.03+f*(.16+.032*j),-.05-f*(1-f)*(.24+.03*j)+.12*f*f,.009+.006*(j%3),0,Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  function draw(now) {
    const t = quiet.matches ? 0 : now/1000;
    const tide = quiet.matches ? 0 : Number(port.dataset.tide || 0);
    flock(t);
    // Follow the slope of the first foreground wave at the hull.
    const u = anchor / harbourScale;
    const phase = 8.4+t*1.46;
    const bow = swell(u-halfHull,phase);
    const stern = swell(u+halfHull,phase);
    const dy = harbourScale*(.053*(bow+stern)/2+.016);
    const roll = Math.atan2(.053*(stern-bow),2*halfHull);
    vessel.style.transform = 'translateY('+dy+'px) rotate('+roll+'rad)';
    contexts.forEach(ctx=>ctx.clearRect(0,0,width,height));
    scaled.forEach((img,i) => {
      const ctx = contexts[i<2 ? 0 : 1];
      const h = height * [.46,.62,.40,.32][i];
      const base = height * [.66,.745,.84,.97][i];
      const scale = Math.max(width*1.12, height*[17,19,14,12][i]);
      const phase = i*4.2 + t*(.98+i*.24);
      const offset = (scale-width)*[.18,.74,.46,.85][i]+(Math.sin(phase*.63)*.14+.035*Math.sin(phase*1.4))*height + tide*height*(i-1.6)*.16;
      const unit = img.width/scale;
      for(let x=0;x<width;x+=2) {
        const u=x/height;
        const chop = Math.sin(9*u-2.6*phase)*Math.cos(3.1*u+phase*.6);
        const lift = .91*swell(u,phase)+.14*chop;
        const y = base-h + lift*height*([.024,.039,.053,.041][i]);
        ctx.drawImage(img,(x+offset+.033*height*chop)*unit,0,2*unit,img.height,x,y,2,base-y);
      }
      if (i===1 || i===2) breakers(ctx,img,phase,unit,offset,base,h,i);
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
    scaled = textures.map((source,i) => {
      const strip = document.createElement('canvas');
      strip.width = Math.ceil(Math.max(width*1.12,height*[17,19,14,12][i]));
      strip.height = Math.ceil(height*[.46,.62,.40,.32][i]*1.4);
      const brush = strip.getContext('2d');
      brush.imageSmoothingQuality = 'high';
      brush.drawImage(source,0,0,strip.width,strip.height);
      if(i===1 || i===2){
        const pixels=brush.getImageData(0,0,strip.width,strip.height).data;
        strip.edge=new Float32Array(strip.width);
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
