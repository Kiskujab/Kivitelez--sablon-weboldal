/* =========================================================================
   Vertex Struktúra Kft. — calculator.js
   Interaktív Építési és Kivitelezési Költségkalkulátor.
   Valós idejű, reális építőipari négyzetméterárakkal számoló logika.
   ========================================================================= */

(function () {
  'use strict';

  /* ---------- Reális (indikatív) építőipari nettó négyzetméterárak ---------- */
  /* Forint / m² alapdíjak fázisonként */
  const BASE_RATES = {
    'tervezes':     45000,   // Csak tervezés (vázlat + engedélyezési + kiviteli terv)
    'szerkezetkesz': 420000, // Szerkezetkész kivitelezés (tervezéssel együtt)
    'kulcsrakesz':  720000   // Teljes kulcsrakész generálkivitelezés (tervezéssel)
  };

  /* Extra opciók felára (Forint / m²) */
  const EXTRA_RATES = {
    'okosotthon':   38000,   // Okosotthon integráció
    'belsoepiteszet': 65000, // Prémium belsőépítészet
    'megujulo':     52000    // Megújuló energia / hőszivattyú
  };

  /* Méret-szorzó: kisebb házaknál magasabb a fajlagos költség */
  function sizeFactor(area) {
    if (area < 100) return 1.08;
    if (area < 200) return 1.0;
    if (area < 350) return 0.96;
    return 0.92;
  }

  const PHASE_LABELS = {
    'tervezes': 'Csak tervezés',
    'szerkezetkesz': 'Szerkezetkész kivitelezés',
    'kulcsrakesz': 'Teljes kulcsrakész generálkivitelezés'
  };
  const EXTRA_LABELS = {
    'okosotthon': 'Okosotthon integráció',
    'belsoepiteszet': 'Prémium belsőépítészet',
    'megujulo': 'Megújuló energia / Hőszivattyú'
  };

  function fmt(value) {
    if (window.VertexFormat && window.VertexFormat.huf) {
      return window.VertexFormat.huf(value);
    }
    return new Intl.NumberFormat('hu-HU').format(Math.round(value)) + ' Ft';
  }

  function init() {
    const root = document.getElementById('kalkulator');
    if (!root) return;

    const slider = document.getElementById('calc-area');
    const areaOut = document.getElementById('calc-area-value');
    const phaseInputs = root.querySelectorAll('input[name="calc-phase"]');
    const extraInputs = root.querySelectorAll('input[name="calc-extra"]');
    const sumOut = document.getElementById('calc-sum');
    const breakdown = document.getElementById('calc-breakdown');

    if (!slider || !sumOut) return;

    function getPhase() {
      let val = 'kulcsrakesz';
      phaseInputs.forEach(function (inp) { if (inp.checked) val = inp.value; });
      return val;
    }

    function selectedExtras() {
      const arr = [];
      extraInputs.forEach(function (inp) { if (inp.checked) arr.push(inp.value); });
      return arr;
    }

    function syncOptionStyles() {
      root.querySelectorAll('.option').forEach(function (opt) {
        const input = opt.querySelector('input');
        if (input) opt.classList.toggle('selected', input.checked);
      });
    }

    function calculate() {
      const area = parseInt(slider.value, 10);
      const phase = getPhase();
      const extras = selectedExtras();
      const factor = sizeFactor(area);

      const baseRate = BASE_RATES[phase];
      const baseCost = baseRate * area * factor;

      /* Extra felárak — a tervezés fázisnál nincs kivitelezési extra */
      let extrasCost = 0;
      const rows = [];

      rows.push({
        k: PHASE_LABELS[phase] + ' · ' + area + ' m²',
        v: fmt(baseCost)
      });

      if (phase !== 'tervezes') {
        extras.forEach(function (ex) {
          const c = EXTRA_RATES[ex] * area * factor;
          extrasCost += c;
          rows.push({ k: EXTRA_LABELS[ex], v: fmt(c) });
        });
      }

      const total = baseCost + extrasCost;

      /* Kiírás */
      sumOut.textContent = fmt(total);

      if (breakdown) {
        let html = '';
        rows.forEach(function (r) {
          html += '<div class="row"><span>' + r.k + '</span><span>' + r.v + '</span></div>';
        });
        if (phase === 'tervezes' && extras.length) {
          html += '<div class="row"><span style="color:var(--steel-dim);font-style:italic;">' +
            'Az extra opciók csak kivitelezési fázis mellett érhetők el.</span><span></span></div>';
        }
        breakdown.innerHTML = html;
      }

      /* Extra opciók letiltása "csak tervezés" esetén */
      extraInputs.forEach(function (inp) {
        const opt = inp.closest('.option');
        if (phase === 'tervezes') {
          inp.disabled = true;
          if (opt) opt.style.opacity = '0.45';
        } else {
          inp.disabled = false;
          if (opt) opt.style.opacity = '';
        }
      });
    }

    /* ---------- Slider ---------- */
    function updateAreaLabel() {
      if (areaOut) areaOut.innerHTML = slider.value + ' <small>m²</small>';
    }
    slider.addEventListener('input', function () {
      updateAreaLabel();
      calculate();
    });

    /* ---------- Fázis és extra opciók ---------- */
    phaseInputs.forEach(function (inp) {
      inp.addEventListener('change', function () {
        syncOptionStyles();
        calculate();
      });
    });
    extraInputs.forEach(function (inp) {
      inp.addEventListener('change', function () {
        syncOptionStyles();
        calculate();
      });
    });

    /* Kattintható kártyák (a teljes .option felület) */
    root.querySelectorAll('.option').forEach(function (opt) {
      opt.addEventListener('click', function (e) {
        if (e.target.tagName === 'INPUT') return;
        const input = opt.querySelector('input');
        if (!input || input.disabled) return;
        if (input.type === 'radio') {
          input.checked = true;
        } else {
          input.checked = !input.checked;
        }
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });

    /* Indulóállapot */
    updateAreaLabel();
    syncOptionStyles();
    calculate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
