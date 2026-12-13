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
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? 'Закрыть' : 'Меню';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Меню'; }
    });
  }

  /* галереи */
  document.querySelectorAll('.gallery').forEach(function (g) {
    var main = g.querySelector('.gallery-main img');
    g.querySelectorAll('.gallery-thumbs button').forEach(function (b) {
      b.addEventListener('click', function () {
        g.querySelectorAll('.gallery-thumbs button').forEach(function (x) { x.setAttribute('aria-current', 'false'); });
        b.setAttribute('aria-current', 'true');
        main.style.opacity = '0';
        var img = new Image();
        img.onload = function () { main.src = img.src; main.srcset = b.dataset.srcset; main.alt = b.dataset.alt; main.style.opacity = '1'; };
        img.src = b.dataset.src;
      });
    });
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
      ['fin-2',scene.alt,'Финский','finskaya_sauna'],
      ['jap-3','Японский номер с джакузи','Японский','japan_sauna'],
      ['tur-1','Джакузи турецкого номера','Турецкий','turkish'],
      ['rus-1','Бильярд в русском номере','Русский','russian_sauna']
    ];
    const caption = document.querySelector('.slider a');
    let index = 0;
    document.querySelectorAll('.slider button').forEach((btn, n) => btn.onclick = () => {
      index = (index + (n ? 1 : -1) + slides.length) % slides.length;
      scene.src = 'img/' + slides[index][0] + '.webp';
      scene.alt = slides[index][1];
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        scene.animate([{opacity:.55,transform:'scale(1.035)'},{opacity:1,transform:'scale(1)'}],{duration:500,easing:'ease-out'});
      }
      caption.textContent = slides[index][2] + ' номер';
      caption.href = slides[index][3] + '/index.html';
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
if (welcome) {
  let start;
  welcome.addEventListener('touchstart', event => {start = event.touches.length === 1 ? event.touches[0] : null}, {passive:true});
  welcome.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy)*2)) {
      welcome.querySelectorAll('.slider button')[dx < 0 ? 1 : 0].click();
    }
    start = null;
  }, {passive:true});
}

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
