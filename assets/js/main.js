(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.nav')) setOpen(false);
    });
    window.matchMedia('(max-width: 960px)').addEventListener('change', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Workshop updates ---------- */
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
        // ลิงก์ในสไลด์ที่ซ่อนอยู่ ไม่ให้กด Tab ไปโดน
        s.querySelectorAll('a').forEach(function (a) { a.tabIndex = i === slideIndex ? 0 : -1; });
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
      var isNews = slides[slideIndex] && slides[slideIndex].classList.contains('hero-slider__slide--news');
      var delay = slideIndex === 0 ? 4200 : (isNews ? 5600 : 3400);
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

  /* ---------- ระบบลายน้ำตอนคัดลอก/ดาวน์โหลดรูปผลงาน (ดูบนเว็บใส ไม่มีลายน้ำ) ---------- */
  var BLANK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var WORK_PATH_RE = /^(.*\/)?assets\/img\/(?:wm\/rtautoshop-)?(work-\d+)(?:-(?:480|960))?\.(?:webp|jpg)(?:\?.*)?$/i;
  var activeWmUrl = '';

  function wmUrlFromPath(src) {
    if (!src) return '';
    var m = String(src).trim().match(WORK_PATH_RE);
    if (!m) return '';
    return (m[1] || '') + 'assets/img/wm/rtautoshop-' + m[2] + '.jpg';
  }

  function wmFilename(url) {
    var m = String(url || '').match(/rtautoshop-work-\d+\.jpg/i);
    return m ? m[0] : 'rtautoshop-photo.jpg';
  }

  function renderWatermarkedPngBlob(wmUrl) {
    return new Promise(function (resolve, reject) {
      var loader = new Image();
      loader.decoding = 'async';
      loader.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          canvas.width = loader.naturalWidth || loader.width;
          canvas.height = loader.naturalHeight || loader.height;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(loader, 0, 0);
          canvas.toBlob(function (blob) {
            if (blob) resolve(blob);
            else reject(new Error('Canvas export failed'));
          }, 'image/png');
        } catch (err) {
          reject(err);
        }
      };
      loader.onerror = function () { reject(new Error('Image load failed')); };
      loader.src = wmUrl;
    });
  }

  function copyWatermarkedImage(wmUrl) {
    if (!wmUrl) return Promise.reject(new Error('No image'));
    if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof window.ClipboardItem === 'function') {
      try {
        var pngPromise = renderWatermarkedPngBlob(wmUrl);
        return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pngPromise })]);
      } catch (err) {
        return renderWatermarkedPngBlob(wmUrl).then(function (blob) {
          return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        });
      }
    }
    return Promise.reject(new Error('Clipboard image unsupported'));
  }

  function bindShieldDrag(shield) {
    shield.addEventListener('dragstart', function (e) {
      var wmUrl = shield.dataset.wmSrc || shield.getAttribute('src') || '';
      if (!wmUrl || wmUrl === BLANK_GIF || !e.dataTransfer) return;
      try {
        var absUrl = new URL(wmUrl, window.location.href).href;
        e.dataTransfer.setData('DownloadURL', 'image/jpeg:' + wmFilename(wmUrl) + ':' + absUrl);
        e.dataTransfer.setData('text/uri-list', absUrl);
        e.dataTransfer.setData('text/plain', absUrl);
      } catch (err) {}
    });
  }

  function loadShield(shield) {
    if (!shield || shield.dataset.wmLoaded === '1') return;
    var wmUrl = shield.dataset.wmSrc;
    if (!wmUrl) return;
    shield.dataset.wmLoaded = '1';
    shield.src = wmUrl;
  }

  function setShieldUrl(shield, wmUrl) {
    if (!shield || !wmUrl) return;
    shield.dataset.wmSrc = wmUrl;
    if (shield.dataset.wmLoaded === '1') {
      shield.src = wmUrl;
    }
  }

  var shieldRegistry = [];

  (function initPortfolioWatermarks() {
    document.querySelectorAll('.stage-tab img').forEach(function (tabImg) {
      tabImg.classList.add('wm-clean');
      tabImg.setAttribute('draggable', 'false');
    });

    var imgs = document.querySelectorAll('img[src*="work-"]');
    imgs.forEach(function (cleanImg) {
      if (cleanImg.closest('.stage-tab') || cleanImg.closest('.lightbox')) return;
      var wmUrl = wmUrlFromPath(cleanImg.getAttribute('src'));
      if (!wmUrl) return;
      var host = cleanImg.parentElement;
      if (!host) return;

      cleanImg.classList.add('wm-clean');
      cleanImg.setAttribute('draggable', 'false');
      host.classList.add('wm-host');

      var shield = document.createElement('img');
      shield.className = 'wm-shield';
      shield.alt = '';
      shield.setAttribute('aria-hidden', 'true');
      shield.decoding = 'async';
      try { shield.fetchPriority = 'low'; } catch (err) {}
      shield.dataset.wmSrc = wmUrl;
      shield.src = BLANK_GIF;
      bindShieldDrag(shield);
      host.appendChild(shield);
      shieldRegistry.push(shield);

      var prime = function () {
        loadShield(shield);
        activeWmUrl = shield.dataset.wmSrc || wmUrl;
      };
      host.addEventListener('pointerenter', prime, { passive: true });
      host.addEventListener('touchstart', prime, { passive: true });
      host.addEventListener('focusin', prime);
      host.addEventListener('contextmenu', prime);
      host.addEventListener('pointerleave', function () {
        if (activeWmUrl === (shield.dataset.wmSrc || wmUrl)) activeWmUrl = '';
      }, { passive: true });
    });

    // โหลดชั้นลายน้ำเฉพาะรูปที่มองเห็นบนจอหลังหน้าหลักโหลดเสร็จ ไม่ให้กระทบความเร็วตอนเปิดเว็บ
    var startObserving = function () {
      if (!('IntersectionObserver' in window)) return;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          loadShield(entry.target);
          io.unobserve(entry.target);
        });
      }, { rootMargin: '180px 0px' });
      shieldRegistry.forEach(function (s) { io.observe(s); });
    };

    var scheduleObserve = function () {
      if ('requestIdleCallback' in window) window.requestIdleCallback(startObserving, { timeout: 2500 });
      else setTimeout(startObserving, 900);
    };

    if (document.readyState === 'complete') scheduleObserve();
    else window.addEventListener('load', scheduleObserve, { once: true });
  })();

  /* ---------- Hero Stage Switcher ---------- */
  var stageTabs = Array.prototype.slice.call(document.querySelectorAll('.stage-tab'));
  var stageImg = document.getElementById('hero-stage-img');
  var stageTag = document.getElementById('hero-stage-tag');
  var stageTitle = document.getElementById('hero-stage-title');
  var stageDetail = document.querySelector('.showcase__detail');

  if (stageTabs.length && stageImg) {
    var stageShield = stageImg.parentElement ? stageImg.parentElement.querySelector('.wm-shield') : null;
    var stageMedia = stageImg.parentElement;
    var stageRequest = 0;

    // โหลดรูปถัดไปให้พร้อมก่อน แล้วค่อยเฟดสลับ จะได้ไม่เห็นจอว่างหรือรูปโหลดครึ่งเดียว
    var fadeStageTo = function (tab) {
      var request = ++stageRequest;
      var next = new Image();
      next.sizes = stageImg.sizes;
      next.srcset = tab.getAttribute('data-stage-srcset') || '';
      next.src = tab.getAttribute('data-stage-src');
      var swap = function () {
        if (request !== stageRequest) return;
        stageImg.srcset = next.srcset;
        stageImg.src = next.src;
        stageImg.alt = tab.getAttribute('data-stage-alt') || '';
        stageMedia.classList.remove('is-switching');
      };
      var ready = next.decode ? next.decode().catch(function () {}) : Promise.resolve();
      if (reduceMotion) { ready.then(swap); return; }
      stageMedia.classList.add('is-switching');
      Promise.all([ready, new Promise(function (done) { setTimeout(done, 300); })]).then(swap);
    };

    var selectStage = function (tab) {
      stageTabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
      var nextSrc = tab.getAttribute('data-stage-src');
      fadeStageTo(tab);
      if (stageShield) {
        var nextWm = wmUrlFromPath(nextSrc);
        if (nextWm) {
          stageShield.dataset.wmLoaded = '1';
          setShieldUrl(stageShield, nextWm);
        }
      }
      if (stageTag) stageTag.textContent = tab.getAttribute('data-stage-tag') || '';
      if (stageTitle) stageTitle.textContent = tab.getAttribute('data-stage-title') || '';
      if (stageDetail) stageDetail.href = tab.getAttribute('data-build');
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

  /* ---------- Lightbox (คีย์บอร์ด + ปัดนิ้วเปลี่ยนรูป + กางนิ้ว/แตะสองครั้งเพื่อซูม + ตัวนับภาพ) ---------- */
  var dialog = document.querySelector('.lightbox');
  var allShots = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (dialog && typeof dialog.showModal === 'function' && allShots.length) {
    var media = dialog.querySelector('.lightbox__media');
    var img = dialog.querySelector('.lightbox__img');
    var wmImg = dialog.querySelector('.lightbox__wm');
    var cap = dialog.querySelector('.lightbox__caption');
    var counter = dialog.querySelector('.lightbox__counter');
    var visibleShots = allShots;
    var current = 0;
    var currentWmUrl = '';
    var opener = null;
    var loadToken = 0;

    if (wmImg) bindShieldDrag(wmImg);

    var getVisibleShots = function (source) {
      var inGallery = source.closest('#gallery-grid');
      return allShots.filter(function (a) {
        var tile = a.closest('.tile');
        if (inGallery) return tile && inGallery.contains(tile) && tile.dataset.filtered !== '0';
        return !tile || tile.dataset.filtered !== '0';
      });
    };

    var show = function (i) {
      if (!visibleShots.length) return;
      current = (i + visibleShots.length) % visibleShots.length;
      var a = visibleShots[current];
      var thumb = a.querySelector('img.wm-clean') || a.querySelector('img');
      var cleanSrc = a.getAttribute('data-clean') || a.getAttribute('href');
      var wmSrc = wmUrlFromPath(cleanSrc) || a.getAttribute('href');
      var alt = thumb ? thumb.alt : '';
      var token = ++loadToken;
      currentWmUrl = wmSrc;
      resetZoom();

      // โหลดรูปใหม่ให้เสร็จก่อนค่อยสลับ ภาพจะได้ไม่กระตุกหรือเปลี่ยนขนาดกลางคัน
      dialog.classList.add('is-loading');
      var next = new Image();
      var swap = function () {
        if (token !== loadToken) return;
        img.src = cleanSrc;
        img.alt = alt;
        dialog.classList.remove('is-loading');
      };
      next.onload = swap;
      next.onerror = swap;
      next.src = cleanSrc;

      if (wmImg) {
        wmImg.dataset.wmSrc = wmSrc;
        wmImg.dataset.wmLoaded = '1';
        wmImg.src = wmSrc;
      }
      cap.textContent = a.getAttribute('data-caption') || '';
      if (counter) counter.textContent = (current + 1) + ' / ' + visibleShots.length;
    };

    /* ซูมเฉพาะรูป ไม่ซูมทั้งหน้า: จุดใต้นิ้วอยู่ที่เดิม ไม่มีแรงเหวี่ยง และไม่เปลี่ยนรูประหว่างซูม */
    var ZOOM_MAX = 3;
    var ZOOM_TAP = 2;
    var zoom = { s: 1, x: 0, y: 0 };
    var fingers = {};
    var gesture = null;
    var lastTap = null;
    var pageZoomed = false;

    var applyZoom = function () {
      media.style.transform = zoom.s > 1 ? 'translate(' + zoom.x + 'px,' + zoom.y + 'px) scale(' + zoom.s + ')' : '';
      dialog.classList.toggle('is-zoomed', zoom.s > 1);
    };
    function resetZoom() {
      zoom.s = 1; zoom.x = 0; zoom.y = 0;
      gesture = null;
      media.classList.remove('is-easing');
      applyZoom();
    }
    // จุดกึ่งกลางของกรอบรูปตอนยังไม่ซูม
    var mediaCenter = function () {
      return { x: media.offsetLeft + media.offsetWidth / 2, y: media.offsetTop + media.offsetHeight / 2 };
    };
    // ลากได้แค่ขอบรูป ไม่ให้รูปหลุดจอ
    var limit = function (value, center, size, view) {
      if (size <= view) return 0;
      return Math.min(size / 2 - center, Math.max(view - center - size / 2, value));
    };
    var setZoom = function (scale, fromPoint, toPoint, base) {
      var c = mediaCenter();
      var s = Math.min(ZOOM_MAX, Math.max(1, scale));
      var x = toPoint.x - c.x - (fromPoint.x - c.x - base.x) / base.s * s;
      var y = toPoint.y - c.y - (fromPoint.y - c.y - base.y) / base.s * s;
      zoom.s = s;
      zoom.x = limit(x, c.x, img.offsetWidth * s, dialog.clientWidth);
      zoom.y = limit(y, c.y, img.offsetHeight * s, dialog.clientHeight);
      applyZoom();
    };
    var toggleZoom = function (point) {
      media.classList.add('is-easing');
      if (zoom.s > 1) { zoom.s = 1; zoom.x = 0; zoom.y = 0; applyZoom(); }
      else setZoom(ZOOM_TAP, point, point, { s: 1, x: 0, y: 0 });
    };
    // ถ้าผู้ใช้ซูมทั้งหน้าไว้ก่อนเปิดรูป ปล่อยให้เบราว์เซอร์จัดการนิ้วเอง จะได้เลื่อนไปหาปุ่มปิดได้
    var syncPageZoom = function () {
      pageZoomed = !!(window.visualViewport && window.visualViewport.scale > 1.01);
      dialog.classList.toggle('is-page-zoomed', pageZoomed);
    };
    if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { if (dialog.open) syncPageZoom(); });
    window.addEventListener('resize', function () { if (dialog.open && zoom.s > 1) resetZoom(); });

    var fingerList = function () { return Object.keys(fingers).map(function (id) { return fingers[id]; }); };
    // เริ่มนับจุดอ้างอิงใหม่ทุกครั้งที่จำนวนนิ้วเปลี่ยน รูปจะได้ไม่กระโดด
    var rebase = function () {
      var list = fingerList();
      if (!gesture || !list.length) return;
      gesture.base = { s: zoom.s, x: zoom.x, y: zoom.y };
      gesture.mid = list.length > 1
        ? { x: (list[0].x + list[1].x) / 2, y: (list[0].y + list[1].y) / 2 }
        : { x: list[0].x, y: list[0].y };
      gesture.dist = list.length > 1 ? Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y) || 1 : 0;
    };

    dialog.addEventListener('pointerdown', function (e) {
      if (pageZoomed || e.button > 0 || e.target.closest('button')) return;
      if (!Object.keys(fingers).length) gesture = { startX: e.clientX, startY: e.clientY, multi: false, moved: false };
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(fingers).length > 1) gesture.multi = true;
      media.classList.remove('is-easing');
      if (e.pointerType === 'mouse' && zoom.s > 1) {
        try { dialog.setPointerCapture(e.pointerId); } catch (err) {}
      }
      rebase();
    });
    dialog.addEventListener('pointermove', function (e) {
      if (!gesture || !fingers[e.pointerId]) return;
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY) > 10) gesture.moved = true;
      var list = fingerList();
      if (list.length > 1) {
        var mid = { x: (list[0].x + list[1].x) / 2, y: (list[0].y + list[1].y) / 2 };
        var dist = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
        setZoom(gesture.base.s * dist / gesture.dist, gesture.mid, mid, gesture.base);
      } else if (zoom.s > 1) {
        setZoom(gesture.base.s, gesture.mid, list[0], gesture.base);
      }
    });
    var endFinger = function (e, cancelled) {
      if (!fingers[e.pointerId]) return;
      delete fingers[e.pointerId];
      if (!gesture) return;
      if (Object.keys(fingers).length) { rebase(); return; }
      var g = gesture;
      if (cancelled || g.multi || e.pointerType === 'mouse') { lastTap = null; return; }
      var dx = e.clientX - g.startX;
      var dy = e.clientY - g.startY;
      if (g.moved) {
        lastTap = null;
        if (zoom.s === 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) show(dx > 0 ? current - 1 : current + 1);
        return;
      }
      var point = { x: e.clientX, y: e.clientY };
      if (lastTap && e.timeStamp - lastTap.t < 320 && Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < 32) {
        lastTap = null;
        toggleZoom(point);
      } else {
        lastTap = { t: e.timeStamp, x: point.x, y: point.y };
      }
    };
    dialog.addEventListener('pointerup', function (e) { endFinger(e, false); });
    dialog.addEventListener('pointercancel', function (e) { endFinger(e, true); });
    media.addEventListener('dblclick', function (e) {
      if (lastPointerType === 'mouse') toggleZoom({ x: e.clientX, y: e.clientY });
    });
    var lastPointerType = '';
    dialog.addEventListener('pointerdown', function (e) { lastPointerType = e.pointerType; }, true);
    // ตอนซูมอยู่ การลากเมาส์คือเลื่อนดูรูป ไม่ใช่ลากไฟล์ออก
    dialog.addEventListener('dragstart', function (e) { if (zoom.s > 1) e.preventDefault(); });
    // กันหน้าเว็บข้างหลังเลื่อนหรือซูมตาม (Safari บน iPhone)
    dialog.addEventListener('touchmove', function (e) { if (!pageZoomed && e.cancelable) e.preventDefault(); }, { passive: false });
    dialog.addEventListener('gesturestart', function (e) { if (!pageZoomed) e.preventDefault(); });

    allShots.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        visibleShots = getVisibleShots(a);
        var idx = visibleShots.indexOf(a);
        opener = a;
        fingers = {};
        lastTap = null;
        img.src = BLANK_GIF;
        img.alt = '';
        syncPageZoom();
        document.documentElement.classList.add('lb-open');
        dialog.showModal();
        show(idx >= 0 ? idx : 0);
      });
    });

    dialog.querySelector('.lightbox__close').addEventListener('click', function () { dialog.close(); });
    dialog.querySelector('.lightbox__prev').addEventListener('click', function () { show(current - 1); });
    dialog.querySelector('.lightbox__next').addEventListener('click', function () { show(current + 1); });

    // แตะพื้นที่ว่างรอบรูปเพื่อปิด แต่ไม่ปิดระหว่างซูมหรือหลังลากนิ้ว
    dialog.addEventListener('click', function (e) {
      if (zoom.s > 1 || (gesture && (gesture.moved || gesture.multi))) return;
      if (e.target.closest('button, .lightbox__caption, .lightbox__counter')) return;
      var box = img.getBoundingClientRect();
      var inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      if (!inside) dialog.close();
    });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    dialog.addEventListener('close', function () {
      // ปิดแล้วเปิดใหม่เร็วๆ: เหตุการณ์ปิดของรอบก่อนต้องไม่มาล้างรูปที่เพิ่งเปิด
      if (dialog.open) return;
      loadToken++;
      fingers = {};
      resetZoom();
      document.documentElement.classList.remove('lb-open');
      if (opener) opener.focus({ preventScroll: true });
    });

    document.addEventListener('copy', function (e) {
      var sel = window.getSelection ? window.getSelection().toString().trim() : '';
      if (sel) return;
      var targetWm = dialog.open ? currentWmUrl : activeWmUrl;
      if (!targetWm) return;
      e.preventDefault();
      copyWatermarkedImage(targetWm).catch(function () {});
    });
  } else {
    document.addEventListener('copy', function (e) {
      var sel = window.getSelection ? window.getSelection().toString().trim() : '';
      if (sel || !activeWmUrl) return;
      e.preventDefault();
      copyWatermarkedImage(activeWmUrl).catch(function () {});
    });
  }



  /* ---------- คลิปหน้าร้านเล่นอัตโนมัติ + ปุ่มเปิด/ปิดเสียง ---------- */
  var reelVideo = document.getElementById('hero-reel-video');
  var reelSound = document.getElementById('hero-reel-sound');
  if (reelVideo) {
    reelVideo.muted = true;
    // โหลดคลิป (ไฟล์ใหญ่) หลังหน้าเว็บโหลดเสร็จ และเมื่อคลิปอยู่ใกล้จอเท่านั้น เพื่อให้เว็บเปิดเร็วบนมือถือ
    var reelLoaded = false;
    // เล่นต่อกันเป็นชุด: คลิปเปิด (hook) → คลิปถัดไป → วนกลับคลิปแรก
    var playlist = (reelVideo.getAttribute('data-playlist') || '').split(/\s+/).filter(Boolean);
    var reelIndex = 0;
    var reelSource = reelVideo.querySelector('source');
    var setReelSrc = function (src) {
      if (reelSource) reelSource.src = src; else reelVideo.src = src;
      reelVideo.load();
    };
    var startReel = function () {
      if (!reelLoaded) {
        reelLoaded = true;
        if (playlist.length) {
          setReelSrc(playlist[0]);
        } else {
          reelVideo.querySelectorAll('source[data-src]').forEach(function (srcEl) {
            srcEl.src = srcEl.getAttribute('data-src');
          });
          reelVideo.load();
        }
      }
      var p = reelVideo.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    };
    if (playlist.length > 1) {
      reelVideo.addEventListener('ended', function () {
        reelIndex = (reelIndex + 1) % playlist.length;
        setReelSrc(playlist[reelIndex]);
        var p = reelVideo.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      });
    } else {
      reelVideo.loop = true;
    }
    var watchReel = function () {
      if (!('IntersectionObserver' in window)) { startReel(); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) startReel();
          else if (reelLoaded && !reelVideo.paused) reelVideo.pause();
        });
      }, { rootMargin: '200px 0px' });
      io.observe(reelVideo);
    };
    if (document.readyState === 'complete') watchReel();
    else window.addEventListener('load', watchReel);

    if (reelSound) {
      var labelSpan = reelSound.querySelector('span');
      reelSound.addEventListener('click', function () {
        if (!reelLoaded) startReel();
        var unmute = reelVideo.muted;
        reelVideo.muted = !unmute;
        if (reelVideo.paused) reelVideo.play().catch(function () {});
        reelSound.setAttribute('aria-pressed', String(unmute));
        reelSound.setAttribute('aria-label', unmute ? 'ปิดเสียงคลิป' : 'เปิดเสียงคลิป');
        if (labelSpan) labelSpan.textContent = unmute ? 'ปิดเสียง' : 'เปิดเสียง';
      });
    }
  }

  /* ---------- PDPA Cookie Consent Manager ---------- */
  (function initPdpaConsent() {
    var STORAGE_KEY = 'rt_cookie_consent_v1';
    var COOKIE_NAME = 'rt_cookie_consent';
    var MAX_AGE_DAYS = 180;
    var MAX_AGE_MS = MAX_AGE_DAYS * 24 * 60 * 60 * 1000;

    var banner = document.getElementById('cookie-banner');
    var modal = document.getElementById('cookie-modal');
    var mapWrap = document.getElementById('contact-map');
    var mapPlaceholder = document.getElementById('map-consent-placeholder');
    var cbFunctional = document.getElementById('consent-functional');
    var cbAnalytics = document.getElementById('consent-analytics');
    var statusText = document.getElementById('pdpa-status-text');
    var tabs = modal ? Array.prototype.slice.call(modal.querySelectorAll('[data-pdpa-tab]')) : [];
    var panels = modal ? Array.prototype.slice.call(modal.querySelectorAll('[data-pdpa-panel]')) : [];

    function readCookie(name) {
      var parts = (document.cookie || '').split('; ');
      for (var i = 0; i < parts.length; i++) {
        var idx = parts[i].indexOf('=');
        if (idx > -1 && parts[i].slice(0, idx) === name) {
          return decodeURIComponent(parts[i].slice(idx + 1));
        }
      }
      return null;
    }

    function loadConsent() {
      var raw = null;
      try { raw = window.localStorage.getItem(STORAGE_KEY); } catch (e) {}
      if (!raw) raw = readCookie(COOKIE_NAME);
      if (!raw) return null;
      try {
        var parsed = JSON.parse(raw);
        if (!parsed || parsed.version !== 1 || !parsed.timestamp) return null;
        var age = Date.now() - Date.parse(parsed.timestamp);
        if (isNaN(age) || age > MAX_AGE_MS) return null;
        return {
          version: 1,
          necessary: true,
          functional: Boolean(parsed.functional),
          analytics: Boolean(parsed.analytics),
          timestamp: parsed.timestamp
        };
      } catch (e) {
        return null;
      }
    }

    function persistConsent(functional, analytics) {
      var record = {
        version: 1,
        necessary: true,
        functional: Boolean(functional),
        analytics: Boolean(analytics),
        timestamp: new Date().toISOString()
      };
      var json = JSON.stringify(record);
      try { window.localStorage.setItem(STORAGE_KEY, json); } catch (e) {}
      var secureFlag = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = COOKIE_NAME + '=' + encodeURIComponent(json) + '; path=/; max-age=' + (MAX_AGE_DAYS * 86400) + '; SameSite=Lax' + secureFlag;
      return record;
    }

    function syncMap(allowMaps) {
      if (!mapWrap) return;
      var existing = mapWrap.querySelector('iframe');
      if (allowMaps) {
        if (!existing) {
          var iframe = document.createElement('iframe');
          iframe.title = 'แผนที่ร้าน RT Auto Shop สถานีบางพลี';
          iframe.src = mapWrap.getAttribute('data-map-src') || '';
          iframe.loading = 'lazy';
          iframe.referrerPolicy = 'no-referrer-when-downgrade';
          mapWrap.appendChild(iframe);
        }
        if (mapPlaceholder) mapPlaceholder.hidden = true;
      } else {
        if (existing) existing.remove();
        if (mapPlaceholder) mapPlaceholder.hidden = false;
      }
    }

    function formatThaiTime(iso) {
      try {
        return new Date(iso).toLocaleString('th-TH', {
          dateStyle: 'medium',
          timeStyle: 'short'
        });
      } catch (e) {
        return iso;
      }
    }

    function renderStatus(consent) {
      if (!statusText) return;
      if (!consent) {
        statusText.textContent = 'ยังไม่ได้เลือก ตอนนี้ใช้เฉพาะคุกกี้ที่จำเป็น';
        return;
      }
      var list = ['คุกกี้ที่จำเป็น'];
      if (consent.functional) list.push('การใช้งาน');
      if (consent.analytics) list.push('การวิเคราะห์');
      statusText.textContent = 'ที่เลือกไว้: ' + list.join(' · ') + ' (บันทึกเมื่อ ' + formatThaiTime(consent.timestamp) + ')';
    }

    function applyConsent(consent) {
      window.RT_CONSENT = consent || { version: 1, necessary: true, functional: false, analytics: false, timestamp: null };
      if (cbFunctional) cbFunctional.checked = Boolean(window.RT_CONSENT.functional);
      if (cbAnalytics) cbAnalytics.checked = Boolean(window.RT_CONSENT.analytics);
      renderStatus(consent);
      if (banner) banner.hidden = Boolean(consent);
      try {
        window.dispatchEvent(new CustomEvent('rt:consent-change', { detail: window.RT_CONSENT }));
      } catch (e) {}
    }

    function switchTab(tabName) {
      tabs.forEach(function (t) {
        var active = t.getAttribute('data-pdpa-tab') === tabName;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      panels.forEach(function (p) {
        p.hidden = p.getAttribute('data-pdpa-panel') !== tabName;
      });
    }

    function openModal(tabName) {
      if (!modal || typeof modal.showModal !== 'function') return;
      var current = loadConsent();
      if (cbFunctional) cbFunctional.checked = current ? current.functional : false;
      if (cbAnalytics) cbAnalytics.checked = current ? current.analytics : false;
      renderStatus(current);
      switchTab(tabName || 'settings');
      if (!modal.open) modal.showModal();
    }

    function closeModal() {
      if (modal && modal.open) modal.close();
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        switchTab(t.getAttribute('data-pdpa-tab'));
      });
    });

    document.querySelectorAll('[data-open-cookie-settings]').forEach(function (btn) {
      btn.addEventListener('click', function () { openModal('settings'); });
    });
    document.querySelectorAll('[data-open-privacy-policy]').forEach(function (btn) {
      btn.addEventListener('click', function () { openModal('policy'); });
    });
    document.querySelectorAll('[data-pdpa-close]').forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
      });
    }

    document.querySelectorAll('[data-cookie-accept]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyConsent(persistConsent(true, true));
        closeModal();
      });
    });
    document.querySelectorAll('[data-cookie-reject]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyConsent(persistConsent(false, false));
        closeModal();
      });
    });
    document.querySelectorAll('[data-cookie-save]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyConsent(persistConsent(
          cbFunctional ? cbFunctional.checked : false,
          cbAnalytics ? cbAnalytics.checked : false
        ));
        closeModal();
      });
    });
    document.querySelectorAll('[data-enable-maps]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cur = loadConsent();
        applyConsent(persistConsent(true, cur ? cur.analytics : false));
      });
    });

    applyConsent(loadConsent());
  })();

  /* ---------- สถิติผู้เข้าชมท้ายเว็บ (ตัวเลขรวม ไม่ใช้คุกกี้ ไม่ระบุตัวตน) ---------- */
  (function () {
    var box = document.querySelector('[data-visit-stats]');
    if (!box || !window.fetch) return;
    var KEY = 'rt_visit_counted';
    var counted = false;
    try { counted = window.sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    var fmt = window.Intl ? new Intl.NumberFormat('th-TH') : { format: String };

    function run() {
      fetch('/api/visits', {
        method: counted ? 'GET' : 'POST',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        credentials: 'omit'
      })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (!data || typeof data.total !== 'number') return;
          if (!counted) { try { window.sessionStorage.setItem(KEY, '1'); } catch (e) {} }
          box.querySelector('[data-visit-today]').textContent = fmt.format(data.today);
          box.querySelector('[data-visit-total]').textContent = fmt.format(data.total);
          box.hidden = false;
        })
        .catch(function () {});
    }

    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 2500 });
    else setTimeout(run, 1200);
  })();

  /* ---------- ปุ่มแชร์หน้าเว็บ (ลิงก์ธรรมดา ไม่โหลดสคริปต์ภายนอก) ---------- */
  (function () {
    if (!document.querySelector('[data-share-row]')) return;
    var canon = document.querySelector('link[rel="canonical"]');
    var pageUrl = (canon && canon.href) || (location.origin + location.pathname);
    var enc = encodeURIComponent(pageUrl);
    document.querySelectorAll('[data-share="line"]').forEach(function (a) {
      a.href = 'https://social-plugins.line.me/lineit/share?url=' + enc;
    });
    document.querySelectorAll('[data-share="facebook"]').forEach(function (a) {
      a.href = 'https://www.facebook.com/sharer/sharer.php?u=' + enc;
    });
    document.querySelectorAll('[data-share="copy"]').forEach(function (btn) {
      var label = btn.querySelector('span');
      var original = label ? label.textContent : '';
      var done = function () {
        if (!label) return;
        label.textContent = 'คัดลอกแล้ว ✓';
        setTimeout(function () { label.textContent = original; }, 2000);
      };
      var fallback = function () {
        var ta = document.createElement('textarea');
        ta.value = pageUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      };
      btn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pageUrl).then(done, fallback);
        } else {
          fallback();
        }
      });
    });
  })();

  /* ---------- ป้ายเปิด/ปิดร้าน (เวลาไทย ทุกวัน 09:00–18:00 ยกเว้นวันหยุดในแถบประกาศ) ---------- */
  (function initOpenBadge() {
    var badges = document.querySelectorAll('[data-open-now]');
    if (!badges.length) return;
    var OPEN = 9 * 60;
    var CLOSE = 18 * 60;
    var holiday = document.querySelector('[data-holiday]');
    var closedFrom = holiday ? Date.parse(holiday.dataset.closedFrom) : Infinity;
    var reopen = holiday ? Date.parse(holiday.dataset.reopen) : -Infinity;
    var inHoliday = function (time) { return time >= closedFrom && time < reopen; };
    var update = function () {
      var now = new Date();
      var minutes = (now.getUTCHours() * 60 + now.getUTCMinutes() + 7 * 60) % 1440;
      var isOpen = minutes >= OPEN && minutes < CLOSE && !inHoliday(now.getTime());
      // เวลาเปิดรอบถัดไปตามปกติ ถ้าตกในวันหยุดให้บอกวันเปิดจริงแทน
      var nextOpen = now.getTime() + (OPEN - minutes + (minutes < OPEN ? 0 : 1440)) * 60000;
      var text = isOpen ? 'ตอนนี้เปิดอยู่' : (minutes < OPEN ? 'เปิดเช้านี้ 09:00 น.' : 'เปิดพรุ่งนี้ 09:00 น.');
      if (!isOpen && inHoliday(nextOpen)) text = holiday.dataset.badge;
      badges.forEach(function (badge) {
        badge.textContent = text;
        badge.classList.toggle('is-open', isOpen);
        badge.hidden = false;
      });
    };
    update();
    setInterval(update, 60000);
  })();

  /* ---------- เมนูบอกว่ากำลังดูส่วนไหนอยู่ ---------- */
  (function initNavSpy() {
    if (!('IntersectionObserver' in window)) return;
    var navLinks = {};
    document.querySelectorAll('.nav__links a[href^="#"]').forEach(function (a) {
      navLinks[a.getAttribute('href').slice(1)] = a;
    });
    var current = null;
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = navLinks[entry.target.id];
        if (entry.isIntersecting) {
          if (current) { current.classList.remove('is-active'); current.removeAttribute('aria-current'); }
          current = link || null;
          if (current) { current.classList.add('is-active'); current.setAttribute('aria-current', 'true'); }
        } else if (link && link === current) {
          link.classList.remove('is-active');
          link.removeAttribute('aria-current');
          current = null;
        }
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    if (Object.keys(navLinks).length) {
      document.querySelectorAll('main > section[id]').forEach(function (section) { spy.observe(section); });
    }
  })();

  /* ---------- เลื่อนถึงแล้วค่อยๆ ขึ้น + ตัวเลขนับ (ข้ามถ้าเครื่องตั้งลดการเคลื่อนไหว) ---------- */
  (function initReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    var targets = document.querySelectorAll(
      '.section__head, .workshop-grid > *, .style-card, .build, .service, .owner__photo, .owner__body, ' +
      '.rating > *, .reason, .faq-layout__head, .faq, .contact > *, .sign__cta'
    );
    var io = new IntersectionObserver(function (entries) {
      var order = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        el.style.setProperty('--reveal-delay', Math.min(order++, 4) * 0.08 + 's');
        el.classList.add('is-in');
        el.addEventListener('animationend', function done(e) {
          if (e.target !== el) return;
          el.removeEventListener('animationend', done);
          el.classList.remove('reveal', 'is-in');
          el.style.removeProperty('--reveal-delay');
        });
      });
    }, { rootMargin: '0px 0px -7% 0px' });
    var fold = window.innerHeight;
    // วัดตำแหน่งทั้งหมดก่อน แล้วค่อยใส่คลาส จะได้ไม่ทำให้หน้าคำนวณเลย์เอาต์ซ้ำ
    Array.prototype.filter.call(targets, function (el) {
      return el.getBoundingClientRect().top > fold;
    }).forEach(function (el) {
      el.classList.add('reveal');
      io.observe(el);
    });

    var counters = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        counters.unobserve(entry.target);
        var el = entry.target;
        var goal = Number(el.getAttribute('data-count'));
        var start = null;
        var tick = function (now) {
          if (start === null) start = now;
          var t = Math.min((now - start) / 1300, 1);
          el.textContent = Math.round(goal * (1 - Math.pow(1 - t, 3))).toLocaleString('en-US');
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach(function (el) { counters.observe(el); });
  })();

  /* ---------- ปีปัจจุบันใน footer ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
