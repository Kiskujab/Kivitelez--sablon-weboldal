/* =========================================================================
   Vertex Struktúra Kft. — main.js
   projects.json és faq.json aszinkron betöltése, referencia kártyák
   dinamikus generálása szűréssel, GYIK accordion működtetése.
   ========================================================================= */

(function () {
  'use strict';

  /* SVG ikonok (inline) */
  const ICONS = {
    area: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>',
    year: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    chevron: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>'
  };

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ===================================================================
     PROJEKTEK
     =================================================================== */
  let allProjects = [];

  function buildProjectCard(p) {
    const cats = (p.categories || []).join(' ');
    const labels = (p.category_labels || [])
      .map(function (l) { return '<span class="chip">' + escapeHtml(l) + '</span>'; })
      .join('');

    const materials = (p.premium_materials || [])
      .map(function (m) { return '<li>' + escapeHtml(m) + '</li>'; })
      .join('');

    const phases = (p.phases || [])
      .map(function (ph) {
        return '<div class="phase"><b>' + escapeHtml(ph.name) + '</b><span>' +
          escapeHtml(ph.detail) + '</span></div>';
      })
      .join('');

    return '' +
      '<article class="project-card reveal" data-categories="' + escapeHtml(cats) + '">' +
        '<div class="project-media">' +
          '<img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.name) +
            '" loading="lazy" decoding="async">' +
          '<div class="media-tags">' + labels + '</div>' +
        '</div>' +
        '<div class="project-body">' +
          '<div class="loc">' + escapeHtml(p.location) + '</div>' +
          '<h3>' + escapeHtml(p.name) + '</h3>' +
          '<p>' + escapeHtml(p.short_description) + '</p>' +
          '<div class="project-meta">' +
            '<div class="m"><b>' + escapeHtml(String(p.area)) + ' m²</b><span>Alapterület</span></div>' +
            '<div class="m"><b>' + escapeHtml(String(p.year)) + '</b><span>Átadás éve</span></div>' +
          '</div>' +
          '<div class="project-details">' +
            '<p style="color:var(--steel);margin-bottom:0;">' + escapeHtml(p.description) + '</p>' +
            '<h4>Felhasznált prémium anyagok</h4>' +
            '<ul>' + materials + '</ul>' +
            '<h4>Megvalósítási fázisok</h4>' +
            phases +
            '<h4>A Vertex csapat szerepe</h4>' +
            '<p style="color:var(--steel);">' + escapeHtml(p.team_role) + '</p>' +
          '</div>' +
          '<button class="toggle-details" type="button" aria-expanded="false">' +
            '<span class="td-label">Részletek megtekintése</span>' + ICONS.chevron +
          '</button>' +
        '</div>' +
      '</article>';
  }

  function renderProjects(projects) {
    const grid = document.getElementById('projects-grid');
    if (!grid) return;

    grid.innerHTML = projects.map(buildProjectCard).join('');

    /* Részletek nyitása/zárása */
    grid.querySelectorAll('.toggle-details').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const card = btn.closest('.project-card');
        const expanded = card.classList.toggle('expanded');
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        btn.querySelector('.td-label').textContent =
          expanded ? 'Részletek elrejtése' : 'Részletek megtekintése';
      });
    });

    /* Reveal újra-aktiválás az új kártyákra */
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(function (entries, o) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            o.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      grid.querySelectorAll('.reveal').forEach(function (el) { obs.observe(el); });
    } else {
      grid.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
    }
  }

  function initFilters() {
    const bar = document.getElementById('project-filters');
    const grid = document.getElementById('projects-grid');
    if (!bar || !grid) return;

    bar.addEventListener('click', function (e) {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;

      bar.querySelectorAll('.filter-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');
      grid.querySelectorAll('.project-card').forEach(function (card) {
        const cats = card.getAttribute('data-categories') || '';
        const show = filter === 'all' || cats.split(' ').indexOf(filter) !== -1;
        card.classList.toggle('is-hidden', !show);
      });
    });
  }

  function loadProjects() {
    const grid = document.getElementById('projects-grid');
    if (!grid) return Promise.resolve();

    return fetch('data/projects.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        allProjects = (data && data.projects) || [];
        renderProjects(allProjects);
        initFilters();
      })
      .catch(function (err) {
        console.error('Hiba a projektek betöltésekor:', err);
        grid.innerHTML =
          '<p style="color:var(--steel-dim);grid-column:1/-1;">' +
          'A referenciák betöltése jelenleg nem sikerült. Kérjük, töltse újra az oldalt.' +
          '</p>';
      });
  }

  /* ===================================================================
     GYIK ACCORDION
     =================================================================== */
  function renderFaq(items) {
    const list = document.getElementById('faq-list');
    if (!list) return;

    list.innerHTML = items.map(function (item, idx) {
      return '' +
        '<div class="faq-item">' +
          '<button class="faq-q" type="button" aria-expanded="false" aria-controls="faq-a-' + idx + '">' +
            '<span>' + escapeHtml(item.question) + '</span>' +
            '<span class="faq-icon">' + ICONS.plus + '</span>' +
          '</button>' +
          '<div class="faq-a" id="faq-a-' + idx + '" role="region">' +
            '<p>' + escapeHtml(item.answer) + '</p>' +
          '</div>' +
        '</div>';
    }).join('');

    list.querySelectorAll('.faq-q').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const item = btn.closest('.faq-item');
        const isOpen = item.classList.contains('open');

        /* Egyszerre csak egy nyitva (accordion viselkedés) */
        list.querySelectorAll('.faq-item.open').forEach(function (openItem) {
          if (openItem !== item) {
            openItem.classList.remove('open');
            openItem.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
          }
        });

        item.classList.toggle('open', !isOpen);
        btn.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
      });
    });
  }

  function loadFaq() {
    const list = document.getElementById('faq-list');
    if (!list) return Promise.resolve();

    return fetch('data/faq.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        renderFaq((data && data.faq) || []);
      })
      .catch(function (err) {
        console.error('Hiba a GYIK betöltésekor:', err);
        list.innerHTML =
          '<p style="color:var(--steel-dim);">A gyakori kérdések betöltése nem sikerült.</p>';
      });
  }

  /* ===================================================================
     INIT
     =================================================================== */
  function init() {
    loadProjects();
    loadFaq();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
