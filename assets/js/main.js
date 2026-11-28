(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- หลอดไฟบนป้าย ---------- */
  var BULB_SPACING = 46;

  function buildBulbs(row, animate) {
    var count = Math.max(6, Math.floor(row.clientWidth / BULB_SPACING));
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var b = document.createElement('span');
      b.className = 'bulb';
      frag.appendChild(b);
    }
    row.textContent = '';
    row.appendChild(frag);

    var bulbs = row.children;
    if (!animate || reduceMotion) {
      for (var j = 0; j < bulbs.length; j++) bulbs[j].classList.add('is-lit');
      return;
    }
    // จังหวะเดียวของหน้า: ไฟติดไล่จากซ้ายไปขวาเหมือนเปิดป้ายร้านตอนค่ำ
    Array.prototype.forEach.call(bulbs, function (bulb, k) {
      setTimeout(function () { bulb.classList.add('is-lit'); }, 350 + k * 55);
    });
  }

  var rows = document.querySelectorAll('.bulbs');
  rows.forEach(function (row) { buildBulbs(row, row.hasAttribute('data-animate')); });

  var lastWidth = window.innerWidth;
  var resizeTimer;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      rows.forEach(function (row) { buildBulbs(row, false); });
    }, 150);
  });

  /* ---------- เมนูมือถือ ---------- */
  var toggle = document.querySelector('.nav__toggle');
  var links = document.getElementById('nav-links');
  if (toggle && links) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      links.classList.toggle('is-open', open);
      toggle.querySelector('.sr-only').textContent = open ? 'ปิดเมนู' : 'เปิดเมนู';
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Lightbox ---------- */
  var dialog = document.querySelector('.lightbox');
  var shots = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (dialog && typeof dialog.showModal === 'function' && shots.length) {
    var img = dialog.querySelector('.lightbox__img');
    var cap = dialog.querySelector('.lightbox__caption');
    var current = 0;
    var opener = null;

    var show = function (i) {
      current = (i + shots.length) % shots.length;
      var a = shots[current];
      var thumb = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      cap.textContent = a.getAttribute('data-caption') || '';
    };

    shots.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        opener = a;
        show(i);
        dialog.showModal();
      });
    });

    dialog.querySelector('.lightbox__close').addEventListener('click', function () { dialog.close(); });
    dialog.querySelector('.lightbox__prev').addEventListener('click', function () { show(current - 1); });
    dialog.querySelector('.lightbox__next').addEventListener('click', function () { show(current + 1); });

    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    dialog.addEventListener('close', function () {
      if (opener) opener.focus();
    });
  }

  /* ---------- ปีปัจจุบันใน footer ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
