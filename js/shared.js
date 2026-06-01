/* =========================================================================
   Vertex Struktúra Kft. — shared.js
   Globális funkciók: navigáció, mobil menü, touch események, sima görgetés,
   header scroll állapot, reveal animációk.
   ========================================================================= */

(function () {
  'use strict';

  /* ---------- Navigáció inicializálása ---------- */
  function initNavigation() {
    const header = document.querySelector('.site-header');
    const toggle = document.querySelector('.nav-toggle');
    const mobileMenu = document.querySelector('.mobile-menu');

    if (!header) return;

    /* Header scroll állapot (füstüveg sötétítése görgetésnél) */
    let ticking = false;
    function onScroll() {
      if (!ticking) {
        window.requestAnimationFrame(function () {
          if (window.scrollY > 24) {
            header.classList.add('scrolled');
          } else {
            header.classList.remove('scrolled');
          }
          ticking = false;
        });
        ticking = true;
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Mobil menü nyitás / zárás ---------- */
    if (toggle && mobileMenu) {
      function openMenu() {
        toggle.classList.add('open');
        mobileMenu.classList.add('open');
        toggle.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
      }
      function closeMenu() {
        toggle.classList.remove('open');
        mobileMenu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
      function toggleMenu() {
        if (mobileMenu.classList.contains('open')) {
          closeMenu();
        } else {
          openMenu();
        }
      }

      /* Kattintás + touch esemény a megbízható mobil működésért */
      toggle.addEventListener('click', function (e) {
        e.preventDefault();
        toggleMenu();
      });
      toggle.addEventListener('touchend', function (e) {
        e.preventDefault();
        toggleMenu();
      }, { passive: false });

      /* Menüpontra kattintva zárjon be */
      mobileMenu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          closeMenu();
        });
      });

      /* Kívülre kattintva / ESC-re zárjon be */
      document.addEventListener('click', function (e) {
        if (
          mobileMenu.classList.contains('open') &&
          !mobileMenu.contains(e.target) &&
          !toggle.contains(e.target)
        ) {
          closeMenu();
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
          closeMenu();
        }
      });

      /* Ablak átméretezésekor (pl. forgatás) zárjon be, ha desktopra vált */
      window.addEventListener('resize', function () {
        if (window.innerWidth > 768 && mobileMenu.classList.contains('open')) {
          closeMenu();
        }
      });

      /* Globálisan elérhetővé tesszük */
      window.VertexNav = { open: openMenu, close: closeMenu, toggle: toggleMenu };
    }
  }

  /* ---------- Sima görgetés a belső hivatkozásokhoz ---------- */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if (!targetId || targetId === '#') return;

        const target = document.querySelector(targetId);
        if (!target) return;

        e.preventDefault();
        const headerH = parseInt(
          getComputedStyle(document.documentElement).getPropertyValue('--header-h')
        ) || 76;
        const offset = headerH + 24;
        const top = target.getBoundingClientRect().top + window.pageYOffset - offset;

        window.scrollTo({
          top: top,
          behavior: 'smooth'
        });
      });
    });
  }

  /* ---------- Aktív menüpont kiemelése görgetés szerint ---------- */
  function initScrollSpy() {
    const sections = Array.prototype.slice.call(document.querySelectorAll('section[id]'));
    const navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
    if (!sections.length || !navLinks.length) return;

    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + id);
          });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (s) { observer.observe(s); });
  }

  /* ---------- Reveal animációk (scroll-be úszó elemek) ---------- */
  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('visible'); });
      return;
    }

    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- Touch swipe segéd (általános, opcionális használatra) ---------- */
  function attachSwipe(element, onLeft, onRight) {
    if (!element) return;
    let startX = 0;
    let startY = 0;
    element.addEventListener('touchstart', function (e) {
      startX = e.changedTouches[0].clientX;
      startY = e.changedTouches[0].clientY;
    }, { passive: true });
    element.addEventListener('touchend', function (e) {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0 && typeof onLeft === 'function') onLeft();
        if (dx > 0 && typeof onRight === 'function') onRight();
      }
    }, { passive: true });
  }
  window.VertexSwipe = attachSwipe;

  /* ---------- Számformázó segédfüggvény (globális) ---------- */
  window.VertexFormat = {
    huf: function (value) {
      return new Intl.NumberFormat('hu-HU', {
        maximumFractionDigits: 0
      }).format(Math.round(value)) + ' Ft';
    },
    number: function (value) {
      return new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 0 }).format(value);
    }
  };

  /* ---------- Aktuális év a footerbe ---------- */
  function initYear() {
    const el = document.querySelector('[data-current-year]');
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ---------- Bootstrap ---------- */
  function init() {
    initNavigation();
    initSmoothScroll();
    initScrollSpy();
    initReveal();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
