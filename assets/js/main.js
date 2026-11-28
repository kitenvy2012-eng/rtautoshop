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

  /* ---------- Hero Copy + People Workshop Auto-Slider ---------- */
  var heroSlider = document.getElementById('hero-slider');
  if (heroSlider) {
    var sliderTrack = heroSlider.querySelector('.hero-slider__track');
    var slides = Array.prototype.slice.call(heroSlider.querySelectorAll('.hero-slider__slide'));
    var dots = Array.prototype.slice.call(heroSlider.querySelectorAll('.hero-slider__dot'));
    var prevBtn = heroSlider.querySelector('[data-slide-prev]');
    var nextBtn = heroSlider.querySelector('[data-slide-next]');
    var slideIndex = 0;
    var slideTimer = null;
    var isPaused = false;
    var touchStart = 0;

    var goToSlide = function (idx) {
      if (!slides.length || !sliderTrack) return;
      slideIndex = ((idx % slides.length) + slides.length) % slides.length;
      sliderTrack.style.transform = 'translateX(-' + (slideIndex * 100) + '%)';
      slides.forEach(function (s, i) {
        s.setAttribute('aria-hidden', String(i !== slideIndex));
      });
      dots.forEach(function (d, i) {
        var active = i === slideIndex;
        d.classList.toggle('is-active', active);
        d.setAttribute('aria-selected', String(active));
      });
    };

    var scheduleNext = function () {
      clearTimeout(slideTimer);
      if (reduceMotion || isPaused || slides.length < 2) return;
      var delay = slideIndex === 0 ? 4200 : 3400;
      slideTimer = setTimeout(function () {
        goToSlide(slideIndex + 1);
        scheduleNext();
      }, delay);
    };

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        goToSlide(i);
        scheduleNext();
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        goToSlide(slideIndex - 1);
        scheduleNext();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goToSlide(slideIndex + 1);
        scheduleNext();
      });
    }

    heroSlider.addEventListener('mouseenter', function () {
      isPaused = true;
      clearTimeout(slideTimer);
    });
    heroSlider.addEventListener('mouseleave', function () {
      isPaused = false;
      scheduleNext();
    });
    heroSlider.addEventListener('focusin', function () {
      isPaused = true;
      clearTimeout(slideTimer);
    });
    heroSlider.addEventListener('focusout', function () {
      isPaused = false;
      scheduleNext();
    });

    heroSlider.addEventListener('touchstart', function (e) {
      if (e.changedTouches && e.changedTouches[0]) {
        touchStart = e.changedTouches[0].clientX;
        isPaused = true;
        clearTimeout(slideTimer);
      }
    }, { passive: true });
    heroSlider.addEventListener('touchend', function (e) {
      if (e.changedTouches && e.changedTouches[0]) {
        var dx = e.changedTouches[0].clientX - touchStart;
        if (Math.abs(dx) > 40) {
          goToSlide(dx > 0 ? slideIndex - 1 : slideIndex + 1);
        }
      }
      isPaused = false;
      scheduleNext();
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearTimeout(slideTimer);
      } else if (!isPaused) {
        scheduleNext();
      }
    });

    goToSlide(0);
    scheduleNext();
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

  /* ---------- กรองแกลเลอรีผลงาน + แบ่งหน้า (หน้าละ 9 ภาพ) ---------- */
  var PER_PAGE = 9;
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var tiles = Array.prototype.slice.call(document.querySelectorAll('#gallery-grid .tile'));
  var galleryEl = document.getElementById('gallery');
  var pagerEl = document.getElementById('gallery-pager');
  var pagerInfo = document.getElementById('pager-info');
  var pagerControls = document.getElementById('pager-controls');
  var activeCat = 'all';
  var currentPage = 1;

  function matchesCat(tile, cat) {
    if (cat === 'all') return true;
    var cats = (tile.getAttribute('data-cats') || '').split(/\s+/);
    return cats.indexOf(cat) !== -1;
  }

  // ซิงก์ตัวเลขจำนวนผลงานบนปุ่มกรองอัตโนมัติ
  filterBtns.forEach(function (btn) {
    var cat = btn.getAttribute('data-filter');
    var badge = btn.querySelector('span');
    if (badge) {
      var count = tiles.filter(function (t) { return matchesCat(t, cat); }).length;
      badge.textContent = String(count);
    }
  });

  function renderGallery(shouldScroll) {
    var matched = tiles.filter(function (t) { return matchesCat(t, activeCat); });
    var total = matched.length;
    var totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    var start = (currentPage - 1) * PER_PAGE;
    var end = start + PER_PAGE;

    tiles.forEach(function (tile) {
      var idx = matched.indexOf(tile);
      tile.dataset.filtered = idx !== -1 ? '1' : '0';
      tile.hidden = !(idx >= start && idx < end);
    });

    if (pagerInfo) {
      var shownFrom = total ? start + 1 : 0;
      var shownTo = Math.min(end, total);
      pagerInfo.textContent = 'แสดง ' + shownFrom + '–' + shownTo + ' จาก ' + total + ' ผลงาน (หน้า ' + currentPage + '/' + totalPages + ')';
    }

    if (pagerControls && pagerEl) {
      pagerEl.hidden = totalPages <= 1;
      pagerControls.textContent = '';

      var makeBtn = function (label, targetPage, disabled, isActive, aria) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pager__btn' + (isActive ? ' is-active' : '');
        b.textContent = label;
        b.disabled = Boolean(disabled);
        if (aria) b.setAttribute('aria-label', aria);
        if (isActive) b.setAttribute('aria-current', 'page');
        b.addEventListener('click', function () {
          currentPage = targetPage;
          renderGallery(true);
        });
        return b;
      };

      pagerControls.appendChild(makeBtn('← ก่อนหน้า', currentPage - 1, currentPage <= 1, false, 'หน้าก่อนหน้า'));
      for (var p = 1; p <= totalPages; p++) {
        pagerControls.appendChild(makeBtn(String(p), p, false, p === currentPage, 'ไปหน้า ' + p));
      }
      pagerControls.appendChild(makeBtn('ถัดไป →', currentPage + 1, currentPage >= totalPages, false, 'หน้าถัดไป'));
    }

    if (shouldScroll && galleryEl) {
      galleryEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function applyFilter(cat) {
    activeCat = cat;
    currentPage = 1;
    filterBtns.forEach(function (b) {
      var active = b.getAttribute('data-filter') === cat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderGallery(false);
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

  renderGallery(false);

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
        return !tile || tile.dataset.filtered !== '0';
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
