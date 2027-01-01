/* ==========================================================================
   EVOXGOLD — Zero-Reflow Lenis Smooth Scroll & Dynamic Curtain Shading Engine
   Inspired by architectural scroll physics: Lenis inertia + hero parallax +
   progressive scroll gölgelendirme (curtain shading veil) + zoom-in scale +
   vertical image parallax + masked heading reveals + floating scrollbar.
   ========================================================================== */
(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var coarse = window.matchMedia('(pointer: coarse)');
  var lenis = null;
  var rafId = 0;
  var recacheTimer = 0;
  var revealObserver = null;
  var maskObserver = null;
  var resizeObs = null;
  var pendingEnters = [];

  var cache = {
    vh: window.innerHeight || 900,
    maxY: 0,
    hero: null,
    heroH: 0,
    heroVeil: null,
    heroMedia: [],
    riseBand: null,
    riseBandMode: null,
    lastHeroShift: -999,
    lastHeroVeil: -1,
    lastBandShade: -1,
    shades: [],
    scales: [],
    parallaxes: [],
    ylHeader: null,
    barEl: null,
    thumbEl: null,
    barH: 0,
    thumbH: 48,
    lastThumbY: -1,
    barHideTimer: 0,
    dragging: false,
    dragOffset: 0
  };

  function clamp(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }

  function expoInOut(t) {
    if (t === 0) return 0;
    if (t === 1) return 1;
    return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
  }

  function ensureVeil(el) {
    if (!el) return null;
    var existing = null;
    for (var i = 0; i < el.children.length; i++) {
      if (el.children[i].classList && el.children[i].classList.contains('evx-shade-veil')) {
        existing = el.children[i];
        break;
      }
    }
    if (!existing) {
      existing = document.createElement('div');
      existing.className = 'evx-shade-veil';
      existing.setAttribute('aria-hidden', 'true');
      el.appendChild(existing);
    }
    return existing;
  }

  function ensureScrollbar() {
    if (reduced.matches || coarse.matches || !document.body) return null;
    var bar = document.getElementById('evxScrollbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'evxScrollbar';
      bar.className = 'evx-scrollbar';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<div class="evx-scroll-thumb"></div>';
      document.body.appendChild(bar);
      var thumb = bar.firstElementChild;

      function jumpToClientY(cy) {
        var rect = bar.getBoundingClientRect();
        var th = cache.thumbH || 44;
        var track = Math.max(1, rect.height - th);
        var ratio = clamp((cy - rect.top - cache.dragOffset) / track);
        var max = lenis && lenis.limit > 0 ? lenis.limit : cache.maxY;
        var targetY = ratio * max;
        if (lenis) lenis.scrollTo(targetY, { immediate: true, force: true });
        else window.scrollTo(0, targetY);
        tickScroll(targetY, max);
      }

      bar.addEventListener('pointerdown', function (e) {
        cache.dragging = true;
        bar.classList.add('is-dragging', 'is-visible');
        var tr = thumb.getBoundingClientRect();
        cache.dragOffset = e.clientY >= tr.top && e.clientY <= tr.bottom ? e.clientY - tr.top : (cache.thumbH || 44) / 2;
        if (bar.setPointerCapture) bar.setPointerCapture(e.pointerId);
        jumpToClientY(e.clientY);
      });
      bar.addEventListener('pointermove', function (e) {
        if (cache.dragging) jumpToClientY(e.clientY);
      });
      function endDrag() {
        if (!cache.dragging) return;
        cache.dragging = false;
        bar.classList.remove('is-dragging');
      }
      bar.addEventListener('pointerup', endDrag);
      bar.addEventListener('pointercancel', endDrag);
    }
    return bar;
  }

  function autoTagPageTargets() {
    // 1. Homepage sections
    var heroSec = document.getElementById('zanaatkarlik');
    if (heroSec) {
      var heroInner = heroSec.querySelector('.main__section') || heroSec;
      heroInner.setAttribute('data-evx-shade', 'hero');
      ensureVeil(heroInner);

      var riseIds = ['koleksiyonlar', 'mucevherat-koleksiyonu', 'dunyamiz'];
      riseIds.forEach(function (id, idx) {
        var sec = document.getElementById(id);
        if (!sec) return;
        var target = sec.firstElementChild || sec;
        target.setAttribute('data-evx-shade', idx === 0 ? 'rise' : 'band');
        ensureVeil(target);
      });

      // Zoom-in scale targets on homepage
      ['#dunyamiz .blog-grid'].forEach(function (sel) {
        var el = document.querySelector(sel);
        if (el) el.setAttribute('data-evx-scale', '0.92');
      });

      // Parallax media targets on homepage
      document.querySelectorAll('#dunyamiz .blog-grid__image').forEach(function (el) {
        el.setAttribute('data-evx-parallax', '22');
      });
      document.querySelectorAll('#koleksiyonlar .collection-card__image img').forEach(function (img) {
        img.setAttribute('data-evx-parallax', '14');
      });

      // Staggered card reveals on homepage
      document.querySelectorAll('.evx-stat-card, .evx-timeline__item, .evx-mission-card, .blog-grid__block').forEach(function (el) {
        el.classList.add('evx-enter');
      });
    }

    // 2. Contact page (/iletisim/)
    var contactWrap = document.querySelector('.contact-container');
    if (contactWrap) {
      contactWrap.setAttribute('data-evx-shade', 'subpage');
      ensureVeil(contactWrap);
      var envStage = document.querySelector('.envelope-stage');
      if (envStage) envStage.setAttribute('data-evx-parallax', '16');
      document.querySelectorAll('.contact-form .form-row, .form-submit-row, .info-contact li, .evx-trust-bar, .mn-footer-col').forEach(function (el) {
        el.classList.add('evx-enter');
      });
      var mnFooter = document.querySelector('footer.mn-footer, footer.evx-lux-footer');
      if (mnFooter) {
        mnFooter.setAttribute('data-evx-shade', 'footer');
        ensureVeil(mnFooter);
      }
    }

    // 3. Legal subpages (/yasal/*.html)
    var ylMain = document.querySelector('main.yl-main');
    if (ylMain) {
      var ylSheet = ylMain.querySelector('.yl-sheet');
      if (ylSheet) {
        ylSheet.setAttribute('data-evx-shade', 'subpage');
        ensureVeil(ylSheet);
      }
      ylMain.querySelectorAll('.yl-head, ol.yl-grid').forEach(function (grp) {
        grp.setAttribute('data-evx-shade', 'subpage');
        ensureVeil(grp);
      });
      ylMain.querySelectorAll('.yl-safe, .yl-card, .yl-sheet article > .yl-alert, .yl-sheet article > h2, .yl-sheet article > p, .yl-sheet article > blockquote, .yl-sheet article > ul, .yl-sheet article > ol, .yl-sheet article > table, .yl-more').forEach(function (el) {
        el.classList.add('evx-enter');
      });
      var ylFooter = document.querySelector('footer.yl-footer, footer.evx-lux-footer');
      if (ylFooter) {
        ylFooter.setAttribute('data-evx-shade', 'footer');
        ensureVeil(ylFooter);
      }
    }

    // 3b. Unified Luxury Footer across all pages (including Homepage)
    var luxFooter = document.querySelector('footer.evx-lux-footer');
    if (luxFooter) {
      luxFooter.setAttribute('data-evx-shade', 'footer');
      ensureVeil(luxFooter);
      luxFooter.querySelectorAll('.evx-lux-footer__brand-block, .evx-lux-footer__concierge, .evx-lux-footer__col, .evx-lux-footer__ribbon').forEach(function (el) {
        el.classList.add('evx-enter');
      });
    }

    // 4. Masked heading reveals (DOM-only, zero inline style attributes for strict CSP)
    if (!reduced.matches) {
      var headingSelectors = '.yl-head h1, .yl-group-title, .evx-corp__title, .collections__title, .evx-catalog__title, .chapter__title';
      document.querySelectorAll(headingSelectors).forEach(function (h) {
        if (h.dataset.evxMasked === '1' || h.querySelector('a, button, svg, input')) return;
        var chunks = h.innerHTML.split(/<br\s*\/?>/i).map(function (s) { return s.trim(); }).filter(Boolean);
        if (!chunks.length) return;
        h.textContent = '';
        chunks.forEach(function (c, i) {
          var outer = document.createElement('span');
          outer.className = 'evx-mask';
          var inner = document.createElement('span');
          inner.className = 'evx-mask__in';
          inner.style.setProperty('--line-i', String(i));
          inner.innerHTML = c;
          outer.appendChild(inner);
          h.appendChild(outer);
        });
        h.dataset.evxMasked = '1';
      });
    }
  }

  function bindObservers() {
    if (reduced.matches || typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll('.evx-enter').forEach(function (el) { el.classList.add('evx-arrived'); });
      document.querySelectorAll('[data-evx-masked="1"]').forEach(function (el) { el.classList.add('evx-revealed'); });
      return;
    }

    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(function (entries, obs) {
      var idx = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty('--evx-delay', Math.min(idx, 4) * 75 + 'ms');
        entry.target.classList.add('evx-arrived');
        obs.unobserve(entry.target);
        idx++;
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });

    pendingEnters = [];
    document.querySelectorAll('.evx-enter').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.98 && r.bottom > 0) {
        el.classList.add('evx-arrived');
      } else {
        pendingEnters.push(el);
        revealObserver.observe(el);
      }
    });

    if (maskObserver) maskObserver.disconnect();
    maskObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('evx-revealed');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });

    document.querySelectorAll('[data-evx-masked="1"]').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
        el.classList.add('evx-revealed');
      } else {
        maskObserver.observe(el);
      }
    });
  }

  function cacheMetrics() {
    var sy = window.scrollY || 0;
    var vh = window.innerHeight || 900;
    cache.vh = vh;
    cache.maxY = Math.max(0, document.documentElement.scrollHeight - vh);
    cache.ylHeader = document.querySelector('header.yl-header');

    // Hero parallax & shading veil
    var heroEl = document.querySelector('[data-evx-shade="hero"]');
    cache.hero = heroEl;
    cache.heroH = heroEl ? heroEl.offsetHeight : 0;
    cache.heroVeil = heroEl ? ensureVeil(heroEl) : null;
    cache.heroMedia = heroEl ? Array.prototype.slice.call(heroEl.querySelectorAll('.announcement--hero, .video__content')) : [];
    cache.lastHeroShift = -999;
    cache.lastHeroVeil = -1;

    // All shaded sections (excluding hero which uses dedicated curve)
    cache.shades = [];
    document.querySelectorAll('[data-evx-shade]').forEach(function (el) {
      var mode = el.getAttribute('data-evx-shade');
      if (mode === 'hero') return;
      var veil = ensureVeil(el);
      var r = el.getBoundingClientRect();
      cache.shades.push({
        el: el,
        veil: veil,
        mode: mode,
        top: r.top + sy,
        h: Math.max(1, r.height),
        lastVeil: -1
      });
    });

    // Zoom-in scale targets (clear transform cleanly before reading rects)
    var scaleNodes = Array.prototype.slice.call(document.querySelectorAll('[data-evx-scale]'));
    scaleNodes.forEach(function (el) { el.style.transform = ''; });
    cache.scales = scaleNodes.map(function (el) {
      var r = el.getBoundingClientRect();
      return {
        el: el,
        top: r.top + sy,
        h: Math.max(1, r.height),
        minS: parseFloat(el.getAttribute('data-evx-scale')) || 0.92,
        lastS: -1
      };
    });

    // Continuous vertical parallax media
    cache.parallaxes = [];
    document.querySelectorAll('[data-evx-parallax]').forEach(function (el) {
      var box = el.parentElement || el;
      var r = box.getBoundingClientRect();
      cache.parallaxes.push({
        el: el,
        top: r.top + sy,
        h: Math.max(1, r.height),
        off: parseFloat(el.getAttribute('data-evx-parallax')) || 20,
        scale: el.tagName === 'IMG' || el.classList.contains('blog-grid__image') ? 1.08 : 1.0,
        lastPy: 9999
      });
    });

    // Floating scrollbar geometry
    var bar = ensureScrollbar();
    cache.barEl = bar;
    cache.thumbEl = bar ? bar.firstElementChild : null;
    if (bar && cache.thumbEl) {
      cache.barH = bar.clientHeight || Math.max(1, vh - 20);
      cache.thumbH = cache.maxY < 100 ? 0 : Math.max(44, Math.min(cache.barH * 0.55, cache.barH * (vh / (cache.maxY + vh))));
      if (cache.thumbH > 0) cache.thumbEl.style.height = cache.thumbH.toFixed(1) + 'px';
      cache.lastThumbY = -1;
    }

    if (lenis && typeof lenis.resize === 'function') lenis.resize();
  }

  function tickScroll(rawY, rawLimit) {
    rafId = 0;
    var y = Math.max(0, typeof rawY === 'number' ? rawY : (window.scrollY || 0));
    var vh = cache.vh;
    var maxY = typeof rawLimit === 'number' && rawLimit > 0 ? rawLimit : cache.maxY;

    // 1. Legal sticky header scroll shadow + guaranteed scroll-reveal sweep
    if (cache.ylHeader) {
      cache.ylHeader.classList.toggle('evx-header--shaded', y > 14);
    }
    if (pendingEnters.length) {
      var nextPending = [];
      for (var pe = 0; pe < pendingEnters.length; pe++) {
        var pel = pendingEnters[pe];
        if (pel.classList.contains('evx-arrived')) continue;
        if (pel.getBoundingClientRect().top <= vh * 1.02) {
          pel.classList.add('evx-arrived');
          if (revealObserver) revealObserver.unobserve(pel);
        } else {
          nextPending.push(pel);
        }
      }
      pendingEnters = nextPending;
    }

    if (!reduced.matches) {
      // 2. Hero parallax + progressive dark curtain shading (gölgelendirme)
      if (cache.hero && cache.heroH > 0) {
        var pHero = clamp(y / cache.heroH);
        var shift = Math.round(pHero * cache.heroH * 2.2) / 10;
        if (Math.abs(shift - cache.lastHeroShift) >= 0.4) {
          cache.lastHeroShift = shift;
          for (var i = 0; i < cache.heroMedia.length; i++) {
            cache.heroMedia[i].style.transform = 'translate3d(0,' + shift + 'px,0)';
          }
        }
        var heroVeilVal = Math.round(clamp((pHero - 0.03) / 0.68) * 0.72 * 1000) / 1000;
        if (cache.heroVeil && heroVeilVal !== cache.lastHeroVeil) {
          cache.lastHeroVeil = heroVeilVal;
          cache.heroVeil.style.setProperty('--evx-veil', String(heroVeilVal));
        }
      }

      // 3. Section-level dynamic scroll shading veil (incoming lift + outgoing dim)
      for (var sIdx = 0; sIdx < cache.shades.length; sIdx++) {
        var item = cache.shades[sIdx];
        var top = item.top - y;
        var bottom = top + item.h;

        // Incoming from bottom: veil lifts smoothly from maxIn -> 0 as section enters viewport
        var maxIn = item.mode === 'subpage' ? 0.22 : 0.40;
        var inShade = 0;
        if (top > vh * 0.14 && top < vh * 1.05) {
          var inProg = clamp((top - vh * 0.14) / (vh * 0.86));
          inShade = inProg * inProg * maxIn;
        } else if (top >= vh * 1.05) {
          inShade = maxIn;
        }

        // Outgoing past top: veil deepens smoothly 0 -> maxOut as section exits upward
        var maxOut = item.mode === 'subpage' ? 0.28 : 0.50;
        var outShade = 0;
        if (top < -vh * 0.08 && bottom > 0 && bottom < vh * 0.72) {
          var outProg = clamp((vh * 0.72 - bottom) / (vh * 0.72));
          outShade = outProg * maxOut;
        } else if (bottom <= 0) {
          outShade = maxOut;
        }

        var v = Math.round(Math.max(inShade, outShade) * 1000) / 1000;
        // Footers & bottom sections always lift to crystal-clear 0 when user reaches bottom of page
        if (item.mode === 'footer' && maxY > 0) {
          var rem = maxY - y;
          var footFade = clamp(rem / Math.max(120, vh * 0.45));
          v = Math.round(Math.min(v, footFade * 0.28) * 1000) / 1000;
        }
        if (v !== item.lastVeil) {
          item.lastVeil = v;
          item.veil.style.setProperty('--evx-veil', String(v));
        }
      }

      // 4. Zoom-in section expansion (power3.out)
      for (var k = 0; k < cache.scales.length; k++) {
        var sc = cache.scales[k];
        var scTop = sc.top - y;
        if (scTop > vh + 140 || scTop + sc.h < -140) continue;
        var raw = clamp((vh - scTop) / (vh * 0.86));
        var eased = 1 - Math.pow(1 - raw, 3);
        var val = Math.round((sc.minS + (1 - sc.minS) * eased) * 1000) / 1000;
        if (val !== sc.lastS) {
          sc.lastS = val;
          sc.el.style.transform = val >= 0.999 ? 'none' : 'scale3d(' + val + ',' + val + ',1)';
        }
      }

      // 5. Continuous vertical image parallax
      for (var pIdx = 0; pIdx < cache.parallaxes.length; pIdx++) {
        var px = cache.parallaxes[pIdx];
        var pTop = px.top - y;
        if (pTop > vh + 140 || pTop + px.h < -140) continue;
        var prog = clamp((vh - pTop) / (vh + px.h));
        var py = Math.round((-px.off + 2 * px.off * prog) * 10) / 10;
        if (Math.abs(py - px.lastPy) >= 0.15) {
          px.lastPy = py;
          px.el.style.transform = px.scale > 1
            ? 'translate3d(0,' + py + 'px,0) scale(' + px.scale + ')'
            : 'translate3d(0,' + py + 'px,0)';
        }
      }
    }

    // 6. Minimal floating architectural scrollbar thumb
    if (cache.barEl && cache.thumbEl && cache.thumbH > 0 && maxY > 0) {
      var ty = Math.round(clamp(y / maxY) * (cache.barH - cache.thumbH) * 10) / 10;
      if (Math.abs(ty - cache.lastThumbY) >= 0.25) {
        cache.lastThumbY = ty;
        cache.thumbEl.style.transform = 'translate3d(0,' + ty + 'px,0)';
        cache.barEl.classList.add('is-visible');
        clearTimeout(cache.barHideTimer);
        if (!cache.dragging) {
          cache.barHideTimer = setTimeout(function () {
            if (cache.barEl) cache.barEl.classList.remove('is-visible');
          }, 1100);
        }
      }
    }
  }

  function scheduleRecache() {
    clearTimeout(recacheTimer);
    recacheTimer = setTimeout(function () {
      cacheMetrics();
      tickScroll(lenis ? lenis.scroll : window.scrollY, lenis ? lenis.limit : cache.maxY);
    }, 150);
  }

  function initLenis() {
    if (lenis || reduced.matches || coarse.matches || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: true,
      anchors: false,
      prevent: function (el) {
        return !!(el && el.closest && el.closest('#mnMenu, .evx-modal, .evx-modal__info, textarea, select, [data-lenis-prevent]'));
      }
    });
    lenis.on('scroll', function (e) {
      tickScroll(e.scroll, e.limit);
    });
    window.EVX_LENIS = lenis;
  }

  function scrollToTarget(destY, durMs) {
    var max = lenis && lenis.limit > 0 ? lenis.limit : cache.maxY;
    var y = Math.max(0, Math.min(max || Math.max(0, document.documentElement.scrollHeight - window.innerHeight), destY));
    if (reduced.matches || durMs <= 0) {
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      tickScroll(y, max);
      return;
    }
    if (lenis) {
      lenis.scrollTo(y, { duration: (durMs || 1400) / 1000, easing: expoInOut });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  function watchOverlays() {
    // Pause Lenis while full-screen menu or product modal is open
    var syncLock = function () {
      if (!lenis) return;
      var locked = document.body.classList.contains('noscroll') ||
        document.body.classList.contains('drawer-open') ||
        !!document.querySelector('dialog[open]');
      if (locked) lenis.stop();
      else lenis.start();
    };
    var mo = new MutationObserver(syncLock);
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    var dlg = document.getElementById('mnMenu');
    if (dlg) mo.observe(dlg, { attributes: true, attributeFilter: ['open'] });
  }

  function boot() {
    autoTagPageTargets();
    bindObservers();
    initLenis();
    cacheMetrics();
    watchOverlays();
    tickScroll(lenis ? lenis.scroll : window.scrollY, lenis ? lenis.limit : cache.maxY);

    window.addEventListener('scroll', function () {
      if (!lenis && !rafId) {
        rafId = requestAnimationFrame(function () {
          tickScroll(window.scrollY, cache.maxY);
        });
      }
    }, { passive: true });
    window.addEventListener('resize', scheduleRecache, { passive: true });

    if (typeof IntersectionObserver !== 'undefined') {
      var luxFt = document.querySelector('footer.evx-lux-footer');
      if (luxFt) {
        var ftObs = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle('evx-footer-in-view', entry.isIntersecting);
          });
        }, { threshold: 0.25 });
        ftObs.observe(luxFt);
      }
    }

    if (typeof ResizeObserver !== 'undefined' && document.body) {
      resizeObs = new ResizeObserver(scheduleRecache);
      resizeObs.observe(document.body);
    }

    // Intercept smooth hash anchor clicks & [data-evx-top] back-to-top buttons with Lenis expoInOut glide
    document.addEventListener('click', function (ev) {
      var topBtn = ev.target && ev.target.closest ? ev.target.closest('[data-evx-top]') : null;
      if (topBtn) {
        ev.preventDefault();
        scrollToTarget(0, 1300);
        return;
      }
      var link = ev.target && ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
      if (!link || link.hasAttribute('data-open-cat')) return;
      var href = link.getAttribute('href');
      if (!href || href === '#') return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      ev.preventDefault();
      var topY = target.getBoundingClientRect().top + (window.scrollY || 0);
      scrollToTarget(topY, 1300);
    });

    window.EVX_SCROLL = {
      scrollTo: scrollToTarget,
      refresh: scheduleRecache,
      get lenis() { return lenis; }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
