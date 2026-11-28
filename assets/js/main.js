(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- หลอดไฟบนป้ายร้าน ---------- */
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
    Array.prototype.forEach.call(bulbs, function (bulb, k) {
      setTimeout(function () { bulb.classList.add('is-lit'); }, 220 + k * 42);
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

  /* ---------- Hero Stage Switcher ---------- */
  var stageTabs = Array.prototype.slice.call(document.querySelectorAll('.stage-tab'));
  var stageImg = document.getElementById('hero-stage-img');
  var stageTag = document.getElementById('hero-stage-tag');
  var stageTitle = document.getElementById('hero-stage-title');
  var stageSub = document.getElementById('hero-stage-sub');

  if (stageTabs.length && stageImg) {
    var selectStage = function (tab) {
      stageTabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      stageImg.src = tab.getAttribute('data-stage-src');
      stageImg.srcset = tab.getAttribute('data-stage-srcset') || '';
      stageImg.alt = tab.getAttribute('data-stage-alt') || '';
      if (stageTag) stageTag.textContent = tab.getAttribute('data-stage-tag') || '';
      if (stageTitle) stageTitle.textContent = tab.getAttribute('data-stage-title') || '';
      if (stageSub) stageSub.textContent = tab.getAttribute('data-stage-sub') || '';
    };
    stageTabs.forEach(function (tab) {
      tab.addEventListener('click', function () { selectStage(tab); });
    });
  }

  /* ---------- กรองแกลเลอรีผลงาน ---------- */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var tiles = Array.prototype.slice.call(document.querySelectorAll('#gallery-grid .tile'));

  function applyFilter(cat) {
    filterBtns.forEach(function (b) {
      var active = b.getAttribute('data-filter') === cat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    tiles.forEach(function (tile) {
      if (cat === 'all') {
        tile.hidden = false;
      } else {
        var cats = (tile.getAttribute('data-cats') || '').split(/\s+/);
        tile.hidden = cats.indexOf(cat) === -1;
      }
    });
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  document.querySelectorAll('[data-jump-filter]').forEach(function (el) {
    el.addEventListener('click', function () {
      applyFilter(el.getAttribute('data-jump-filter'));
    });
  });

  /* ---------- เช็กราคา & จัดชุดส่ง LINE ---------- */
  var carChips = Array.prototype.slice.call(document.querySelectorAll('#car-chips .chip'));
  var itemChips = Array.prototype.slice.call(document.querySelectorAll('#item-chips .chip'));
  var quoteOut = document.getElementById('quote-output');
  var quoteCopyBtn = document.getElementById('quote-copy-line');
  var quoteStatus = document.getElementById('quote-status');

  function getSelectedCar() {
    var active = carChips.find(function (c) { return c.classList.contains('is-selected'); });
    return active ? active.getAttribute('data-car') : 'รถกระบะ / SUV';
  }

  function getSelectedItems() {
    return itemChips
      .filter(function (c) { return c.classList.contains('is-selected'); })
      .map(function (c) { return c.getAttribute('data-item'); });
  }

  function renderQuote() {
    if (!quoteOut) return;
    var car = getSelectedCar();
    var items = getSelectedItems();
    var listText = items.length ? items.join(', ') : 'ขอคำแนะนำชุดแต่งที่เหมาะกับรถ';
    quoteOut.textContent =
      'สวัสดีครับ สนใจแต่งรถที่ RT Autoshop สถานีบางพลี\n' +
      '• รุ่นรถ: ' + car + '\n' +
      '• รายการที่สนใจ: ' + listText + '\n' +
      'รบกวนเช็กสต็อกและประเมินราคาติดตั้งให้หน่อยครับ';
  }

  carChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      carChips.forEach(function (c) { c.classList.remove('is-selected'); });
      chip.classList.add('is-selected');
      renderQuote();
    });
  });

  itemChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chip.classList.toggle('is-selected');
      renderQuote();
    });
  });

  document.querySelectorAll('[data-preset-car]').forEach(function (link) {
    link.addEventListener('click', function () {
      var car = link.getAttribute('data-preset-car');
      var item = link.getAttribute('data-preset-item');
      carChips.forEach(function (c) {
        c.classList.toggle('is-selected', c.getAttribute('data-car') === car);
      });
      if (item) {
        itemChips.forEach(function (c) {
          c.classList.toggle('is-selected', c.getAttribute('data-item') === item);
        });
      }
      renderQuote();
    });
  });

  if (quoteCopyBtn && quoteOut) {
    quoteCopyBtn.addEventListener('click', function () {
      var text = quoteOut.textContent;
      var openLine = function () {
        window.open('https://line.me/ti/p/~rtauto2511', '_blank', 'noopener');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (quoteStatus) quoteStatus.textContent = 'คัดลอกข้อความแล้ว! วางส่งในแชท LINE (rtauto2511) ได้เลยครับ';
          openLine();
        }).catch(function () {
          if (quoteStatus) quoteStatus.textContent = 'เปิด LINE แล้ว สามารถพิมพ์รุ่นรถส่งหาป๋าได้เลยครับ';
          openLine();
        });
      } else {
        openLine();
      }
    });
  }
  renderQuote();

  /* ---------- Lightbox (รองรับคีย์บอร์ด + ปัดนิ้วบนมือถือ + ตัวนับภาพ) ---------- */
  var dialog = document.querySelector('.lightbox');
  var allShots = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (dialog && typeof dialog.showModal === 'function' && allShots.length) {
    var img = dialog.querySelector('.lightbox__img');
    var cap = dialog.querySelector('.lightbox__caption');
    var counter = dialog.querySelector('.lightbox__counter');
    var visibleShots = allShots;
    var current = 0;
    var opener = null;
    var touchStartX = 0;

    var getVisibleShots = function () {
      return allShots.filter(function (a) {
        var tile = a.closest('.tile');
        return !tile || !tile.hidden;
      });
    };

    var show = function (i) {
      if (!visibleShots.length) return;
      current = (i + visibleShots.length) % visibleShots.length;
      var a = visibleShots[current];
      var thumb = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      cap.textContent = a.getAttribute('data-caption') || '';
      if (counter) counter.textContent = (current + 1) + ' / ' + visibleShots.length;
    };

    allShots.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        visibleShots = getVisibleShots();
        var idx = visibleShots.indexOf(a);
        opener = a;
        show(idx >= 0 ? idx : 0);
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
    dialog.addEventListener('touchstart', function (e) {
      if (e.changedTouches && e.changedTouches[0]) touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    dialog.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) show(dx > 0 ? current - 1 : current + 1);
    }, { passive: true });
    dialog.addEventListener('close', function () {
      if (opener) opener.focus();
    });
  }

  /* ---------- สถานะร้านเปิด/ปิดตอนนี้ (เวลาไทย) ---------- */
  var badges = document.querySelectorAll('[data-open-badge]');
  if (badges.length && window.Intl) {
    var OPEN = 9 * 60;
    var CLOSE = 18 * 60;

    var updateOpenStatus = function () {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var h = 0, m = 0;
      parts.forEach(function (p) {
        if (p.type === 'hour') h = parseInt(p.value, 10);
        if (p.type === 'minute') m = parseInt(p.value, 10);
      });
      var now = h * 60 + m;
      var open = now >= OPEN && now < CLOSE;
      var label = open
        ? (CLOSE - now <= 60 ? 'เปิดอยู่ · ใกล้ปิดแล้ว' : 'เปิดอยู่ตอนนี้')
        : 'ปิดแล้ว · เปิด 09:00 น.';
      badges.forEach(function (badge) {
        badge.textContent = label;
        badge.classList.toggle('is-open', open);
        badge.hidden = false;
      });
    };
    updateOpenStatus();
    setInterval(updateOpenStatus, 60000);
  }


  /* ---------- คลิปหน้าร้านเล่นอัตโนมัติ + ปุ่มเปิด/ปิดเสียง ---------- */
  var reelVideo = document.getElementById('hero-reel-video');
  var reelSound = document.getElementById('hero-reel-sound');
  if (reelVideo) {
    reelVideo.muted = true;
    var playPromise = reelVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {});
    }
    if (reelSound) {
      var labelSpan = reelSound.querySelector('span');
      reelSound.addEventListener('click', function () {
        var unmute = reelVideo.muted;
        reelVideo.muted = !unmute;
        if (reelVideo.paused) reelVideo.play().catch(function () {});
        reelSound.setAttribute('aria-pressed', String(unmute));
        reelSound.setAttribute('aria-label', unmute ? 'ปิดเสียงคลิป' : 'เปิดเสียงคลิป');
        if (labelSpan) labelSpan.textContent = unmute ? 'ปิดเสียง' : 'เปิดเสียง';
      });
    }
  }

  /* ---------- ปีปัจจุบันใน footer ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
