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

  /* бирки один раз качнулись при загрузке */
  var tags = document.querySelector('.tags[data-settle]');
  if (tags) requestAnimationFrame(function () { tags.classList.add('settle'); });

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

  /* калькулятор */
  var ROOMS = {
    fin: { name: 'Финский', base: 8, max: 15, day: 1500, eve: 2000, wkd: 2500, ny: 3500 },
    tur: { name: 'Турецкий', base: 6, max: 8, day: 1200, eve: 1400, wkd: 2000, ny: 3000 },
    rus: { name: 'Русский', base: 8, max: 15, day: 1200, eve: 1700, wkd: 2200, ny: 3500 },
    jap: { name: 'Японский', base: 4, max: 6, day: 1000, eve: 1200, wkd: 1700, ny: 2500 }
  };
  var HOLIDAYS = ['02-23', '03-08', '05-01', '05-09', '06-12', '11-04'];
  var EXTRA_GUEST = 200;
  var WA = '79137723050';

  function md(d) { return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function isNY(d) { var k = md(d); return k === '12-31' || (k >= '01-01' && k <= '01-04'); }
  function isWkdDay(d) {
    var k = md(d), w = d.getDay();
    return w === 0 || w === 6 || HOLIDAYS.indexOf(k) > -1 || (k >= '01-05' && k <= '01-10');
  }
  function rateAt(room, d) {
    if (isNY(d)) return { p: room.ny, t: 'новогодний тариф' };
    var h = d.getHours(), w = d.getDay();
    if (isWkdDay(d)) return { p: room.wkd, t: 'выходной тариф' };
    if (h >= 18) return w === 5 ? { p: room.wkd, t: 'пт после 18:00' } : { p: room.eve, t: 'вечер пн–чт' };
    return { p: room.day, t: 'будни до 18:00' };
  }
  function rub(n) { return n.toLocaleString('ru-RU') + ' ₽'; }

  var form = document.querySelector('#calc-form');
  if (form) {
    var dateEl = form.querySelector('[name=date]');
    var hourEl = form.querySelector('[name=hour]');
    var hoursOut = form.querySelector('#hours-out');
    var guestsOut = form.querySelector('#guests-out');
    var hours = 3, guests = 4;
    var now = new Date();
    dateEl.value = now.getFullYear() + '-' + md(now);
    dateEl.min = dateEl.value;
    for (var i = 0; i < 24; i++) {
      var o = document.createElement('option');
      o.value = i; o.textContent = String(i).padStart(2, '0') + ':00';
      if (i === 18) o.selected = true;
      hourEl.appendChild(o);
    }
    var preset = form.dataset.room;
    if (preset) { var r = form.querySelector('[name=room][value=' + preset + ']'); if (r) r.checked = true; }

    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]');
      if (!b) return;
      var key = b.dataset.step, dir = +b.dataset.dir;
      if (key === 'hours') hours += dir; else guests += dir;
      calc();
    });
    form.addEventListener('input', calc);
    form.addEventListener('change', calc);

    function calc() {
      var room = ROOMS[form.querySelector('[name=room]:checked').value];
      var parts = dateEl.value.split('-');
      var start = new Date(+parts[0], +parts[1] - 1, +parts[2], +hourEl.value, 0, 0);
      if (isNaN(start)) return;
      var minH = (isWkdDay(start) || isNY(start) || start.getHours() >= 22) ? 3 : 2;
      hours = Math.max(minH, Math.min(24, hours));
      guests = Math.max(1, Math.min(room.max, guests));
      hoursOut.textContent = hours + ' ч';
      guestsOut.textContent = guests;
      form.querySelector('[data-step=hours][data-dir="-1"]').disabled = hours <= minH;
      form.querySelector('[data-step=guests][data-dir="-1"]').disabled = guests <= 1;
      form.querySelector('[data-step=guests][data-dir="1"]').disabled = guests >= room.max;
      form.querySelector('#min-hint').textContent = 'Минимум ' + minH + ' ч' + (minH === 3 ? ' — выходные, праздники или начало после 22:00.' : ' в будни до 22:00.');
      form.querySelector('#guest-hint').textContent = 'В цене до ' + room.base + ' гостей, всего можно до ' + room.max + '. Дети до 7 лет не считаются.';

      var groups = {}, order = [], rates = [];
      for (var k = 0; k < hours; k++) {
        var d = new Date(start.getTime() + k * 3600e3);
        var r = rateAt(room, d);
        rates.push(r.p);
        var key = r.t + '|' + r.p;
        if (!groups[key]) { groups[key] = { t: r.t, p: r.p, n: 0 }; order.push(key); }
        groups[key].n++;
      }
      var sum = rates.reduce(function (a, b) { return a + b; }, 0);
      var free = hours >= 5 ? Math.min.apply(null, rates) : 0;
      var disc = form.querySelector('[name=disc]').value !== '' ? Math.round((sum - free) * 0.1) : 0;
      var extra = Math.max(0, guests - room.base) * EXTRA_GUEST;
      var total = sum - free - disc + extra;

      var lines = order.map(function (k) { var g = groups[k]; return [g.n + ' ч × ' + rub(g.p) + ', ' + g.t, rub(g.n * g.p)]; });
      if (free) lines.push(['Час в подарок за 5 часов', '−' + rub(free)]);
      if (disc) lines.push(['Скидка 10%', '−' + rub(disc)]);
      if (extra) lines.push(['Доплата за ' + (guests - room.base) + ' гост. сверх ' + room.base, rub(extra)]);
      var ul = document.querySelector('#receipt-lines');
      ul.innerHTML = '';
      lines.forEach(function (l) {
        var li = document.createElement('li');
        var a = document.createElement('span'); a.textContent = l[0];
        var b = document.createElement('span'); b.textContent = l[1];
        li.appendChild(a); li.appendChild(b); ul.appendChild(li);
      });
      document.querySelector('#receipt-room').textContent = room.name + ' номер';
      document.querySelector('#total').textContent = rub(total);
      document.querySelector('#prepay').textContent = rub(Math.round(total / 2));

      var dStr = start.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' });
      var msg = 'Здравствуйте! Хочу забронировать ' + room.name.toLowerCase() + ' номер: ' + dStr + ', с ' +
        String(start.getHours()).padStart(2, '0') + ':00 на ' + hours + ' ч, гостей ' + guests + '. По калькулятору на сайте выходит ' + rub(total) + '.';
      document.querySelector('#wa-link').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
    }
    calc();
  }

  /* согласие и Яндекс.Метрика: счётчик запускается только после «Хорошо» */
  var METRIKA = 85501756;
  function loadMetrika() {
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(METRIKA, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }
  var consent = document.querySelector('.consent');
  var stored = null;
  try { stored = localStorage.getItem('consent'); } catch (e) {}
  
  else if (consent) {
    consent.hidden = false;
    consent.querySelector('button').addEventListener('click', function () {
      try { localStorage.setItem('consent', 'yes'); } catch (e) {}
      consent.hidden = true;
    });
  }
})();
