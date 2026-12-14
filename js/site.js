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
      const timing = {duration:720,easing:'cubic-bezier(.22,.68,.26,1)',fill:'forwards'};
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
    const caption = document.querySelector('.slider a');
    const switchPhoto = photoSwitcher(scene.parentElement);
    let index = 0;
    document.querySelectorAll('.slider button').forEach((btn, n) => btn.onclick = () => {
      index = (index + (n ? 1 : -1) + slides.length) % slides.length;
      const [src,alt,name,slug] = slides[index];
      switchPhoto('img/' + src + '.webp',alt,null,() => {
        caption.textContent = name + ' номер';
        caption.href = slug + '/index.html';
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches && caption.parentNode.animate)
          caption.parentNode.animate([{opacity:.3},{opacity:1}],{duration:420});
      });
    });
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
if (welcome) swipePhotos(welcome, dir => welcome.querySelectorAll('.slider button')[dir > 0 ? 1 : 0].click());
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
  ['Днём','Вечером','Выходные'].forEach((label,i) => {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.onclick = () => {
      for (const other of periods.children) other.setAttribute('aria-pressed',String(other === btn));
      if (rates.dataset.time != null && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        values.forEach((v,n) => v.animate?.([{opacity:.25},{opacity:1}],{duration:390,delay:n*38,fill:'backwards'}));
      }
      rates.dataset.time = i;
      caption.textContent = rooms[0].querySelectorAll('th')[i].textContent;
      rooms.forEach((room,j) => values[j].textContent = room.querySelectorAll('td')[i].textContent);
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
      const vase = box.closest('#skidki')?.querySelector('.amphora');
      if (vase) vase.animate([{rotate:'0deg'},{rotate:'-9deg'},{rotate:'5deg'},{rotate:'-2deg'},{rotate:'0deg'}],
        {duration:980,easing:'ease-in-out'});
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
  const layers = [...port.querySelectorAll('canvas')];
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
  let harbourScale, anchor, travel;
  function swell(u,phase) {
    return Math.sin(u*2.85-phase)+.47*Math.sin(u*4.7+phase*1.27)+.2*Math.sin(u*8.6-phase*2);
  }
  function draw(now) {
    const t = quiet.matches ? 0 : now/1000;
    const tide = quiet.matches ? 0 : Number(port.dataset.tide || 0);
    // Follow the slope of the first foreground wave at the hull.
    const dx = -travel*(.55-.45*Math.cos(t*.34));
    const u = (anchor+dx)/harbourScale;
    const phase = 8.4+t*1.14;
    const dy = harbourScale*(.037*swell(u,phase)+.014);
    const roll = 2.8*(swell(u+.22,phase)-swell(u-.22,phase));
    vessel.style.transform = 'translate('+dx+'px,'+dy+'px) rotate('+roll+'deg)';
    contexts.forEach(ctx=>ctx.clearRect(0,0,width,height));
    scaled.forEach((img,i) => {
      const ctx = contexts[i<2 ? 0 : 1];
      const h = height * [.46,.62,.40,.32][i];
      const base = height * [.71,.79,.90,.98][i];
      const scale = Math.max(width*1.12, height*[17,19,14,12][i]);
      const phase = i*4.2 + t*(.78+i*.18);
      const offset = (scale-width)*[.18,.74,.46,.85][i]+Math.sin(phase)*height*.09 + tide*height*(i-1.6)*.16;
      const unit = img.width/scale;
      for(let x=0;x<width;x+=2) {
        const u=x/height;
        const lift = swell(u,phase);
        const y = base-h + lift*height*(i===0 ? .032 : .061);
        ctx.drawImage(img,(x+offset)*unit,0,2*unit,img.height,x,y,2,base-y);
      }
    });
    layers[0].classList.add('ready');
  }
  function resize() {
    const ratio = Math.min(2,devicePixelRatio);
    harbourScale = port.clientHeight;
    anchor = tower.offsetLeft - tower.offsetWidth*.315;
    travel = Math.min(tower.offsetWidth*.28,Math.max(0,anchor-tower.offsetWidth*.08));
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
