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
      ['jap-4',scene.alt,'Японский','japan_sauna'],
      ['fin-2','Камин и аквариум финского номера','Финский','finskaya_sauna'],
      ['tur-1','Джакузи турецкого номера','Турецкий','turkish'],
      ['rus-1','Бильярд в русском номере','Русский','russian_sauna']
    ];
    const caption = document.querySelector('.slider a');
    let index = 0;
    document.querySelectorAll('.slider button').forEach((btn, n) => btn.onclick = () => {
      index = (index + (n ? 1 : -1) + slides.length) % slides.length;
      scene.src = 'img/' + slides[index][0] + '.webp';
      scene.alt = slides[index][1];
      caption.textContent = slides[index][2] + ' номер';
      caption.href = slides[index][3] + '/index.html';
    });
  }
})();
