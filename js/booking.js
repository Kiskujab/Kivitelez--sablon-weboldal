/* =========================================================================
   Vertex Struktúra Kft. — booking.js
   4 lépéses Helyszíni Felmérés és Konzultáció-foglaló wizard.
   1) Projekt típusa  2) Naptárrács (hétvégék/ünnepek tiltva)
   3) Idősávok  4) Ügyféladatok + összefoglaló modal
   ========================================================================= */

(function () {
  'use strict';

  /* Magyar ünnepnapok (fix, ismétlődő — hó-nap) + 2026-os mozgó ünnepek */
  const FIXED_HOLIDAYS = [
    '01-01', '03-15', '05-01', '08-20', '10-23', '11-01', '12-25', '12-26'
  ];
  const MOVING_HOLIDAYS_2026 = [
    '2026-04-03', // Nagypéntek
    '2026-04-06', // Húsvéthétfő
    '2026-05-25', // Pünkösdhétfő
    '2026-12-24'  // Szenteste (munkaszüneti gyakorlat)
  ];

  const TIME_SLOTS = ['09:00', '11:00', '14:00', '16:00'];

  const MONTHS_HU = [
    'január', 'február', 'március', 'április', 'május', 'június',
    'július', 'augusztus', 'szeptember', 'október', 'november', 'december'
  ];
  const DOW_HU = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];

  const PROJECT_TYPES = {
    'uj-epites': 'Új építés',
    'bovites': 'Bővítés',
    'atepites': 'Szerkezetkész átépítés'
  };

  /* Állapot */
  const state = {
    step: 1,
    projectType: null,
    date: null,        // Date objektum
    slot: null,
    viewYear: null,
    viewMonth: null,
    name: '',
    phone: '',
    location: '',
    address: ''
  };

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function isHoliday(date) {
    const md = pad(date.getMonth() + 1) + '-' + pad(date.getDate());
    const ymd = date.getFullYear() + '-' + md;
    return FIXED_HOLIDAYS.indexOf(md) !== -1 || MOVING_HOLIDAYS_2026.indexOf(ymd) !== -1;
  }

  function isWeekend(date) {
    const d = date.getDay();
    return d === 0 || d === 6;
  }

  function isPast(date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  }

  function isSelectable(date) {
    return !isWeekend(date) && !isHoliday(date) && !isPast(date);
  }

  function formatDateHu(date) {
    return date.getFullYear() + '. ' + MONTHS_HU[date.getMonth()] + ' ' +
      date.getDate() + '. (' + ['vasárnap', 'hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat'][date.getDay()] + ')';
  }

  function init() {
    const root = document.getElementById('foglalas');
    if (!root) return;

    const panes = root.querySelectorAll('.wizard-pane');
    const indicators = root.querySelectorAll('.wizard-step-ind');
    const btnNext = root.querySelector('[data-wizard-next]');
    const btnPrev = root.querySelector('[data-wizard-prev]');

    /* ---------- Lépésváltás ---------- */
    function goToStep(step) {
      state.step = step;
      panes.forEach(function (p) {
        p.classList.toggle('active', parseInt(p.getAttribute('data-step'), 10) === step);
      });
      indicators.forEach(function (ind) {
        const s = parseInt(ind.getAttribute('data-step'), 10);
        ind.classList.toggle('active', s === step);
        ind.classList.toggle('done', s < step);
      });

      if (btnPrev) btnPrev.style.visibility = step === 1 ? 'hidden' : 'visible';
      if (btnNext) {
        btnNext.querySelector('.next-label').textContent =
          step === 4 ? 'Foglalás véglegesítése' : 'Tovább';
      }
      updateNextState();
    }

    function updateNextState() {
      if (!btnNext) return;
      let ok = false;
      if (state.step === 1) ok = !!state.projectType;
      else if (state.step === 2) ok = !!state.date;
      else if (state.step === 3) ok = !!state.slot;
      else if (state.step === 4) ok = true; // validáció a véglegesítéskor
      btnNext.disabled = !ok;
    }

    /* ---------- 1. lépés: projekt típusa ---------- */
    root.querySelectorAll('.choice-card[data-project-type]').forEach(function (card) {
      card.addEventListener('click', function () {
        root.querySelectorAll('.choice-card[data-project-type]').forEach(function (c) {
          c.classList.remove('selected');
        });
        card.classList.add('selected');
        state.projectType = card.getAttribute('data-project-type');
        updateNextState();
      });
    });

    /* ---------- 2. lépés: naptár ---------- */
    const calTitle = root.querySelector('#cal-month-label');
    const calGrid = root.querySelector('#calendar-grid');
    const calPrev = root.querySelector('#cal-prev');
    const calNext = root.querySelector('#cal-next');

    const now = new Date();
    state.viewYear = now.getFullYear();
    state.viewMonth = now.getMonth();

    function renderCalendar() {
      if (!calGrid || !calTitle) return;

      calTitle.textContent = MONTHS_HU[state.viewMonth] + ' ' + state.viewYear;

      let html = '';
      DOW_HU.forEach(function (d) {
        html += '<div class="cal-dow">' + d + '</div>';
      });

      const first = new Date(state.viewYear, state.viewMonth, 1);
      /* Hétfő-kezdetű rács: JS-ben vasárnap=0 -> alakítsuk H=0..V=6 */
      let startOffset = first.getDay() - 1;
      if (startOffset < 0) startOffset = 6;

      for (let i = 0; i < startOffset; i++) {
        html += '<div class="cal-day empty"></div>';
      }

      const daysInMonth = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(state.viewYear, state.viewMonth, day);
        const selectable = isSelectable(date);
        const isSel = state.date &&
          state.date.getFullYear() === date.getFullYear() &&
          state.date.getMonth() === date.getMonth() &&
          state.date.getDate() === date.getDate();

        let cls = 'cal-day';
        if (selectable) cls += ' available';
        else cls += ' disabled';
        if (isSel) cls += ' selected';

        html += '<button type="button" class="' + cls + '" ' +
          (selectable ? 'data-day="' + day + '"' : 'disabled') + '>' + day + '</button>';
      }

      calGrid.innerHTML = html;

      calGrid.querySelectorAll('.cal-day.available').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const day = parseInt(btn.getAttribute('data-day'), 10);
          state.date = new Date(state.viewYear, state.viewMonth, day);
          state.slot = null; // dátum váltáskor idősáv törlése
          renderCalendar();
          renderSlots();
          updateNextState();
        });
      });

      /* Előző hónap gomb tiltása, ha a jelenlegi hónap előttre mutatna */
      if (calPrev) {
        const atCurrentMonth = state.viewYear === now.getFullYear() &&
          state.viewMonth === now.getMonth();
        calPrev.disabled = atCurrentMonth;
      }
    }

    function shiftMonth(delta) {
      state.viewMonth += delta;
      if (state.viewMonth > 11) { state.viewMonth = 0; state.viewYear++; }
      if (state.viewMonth < 0) { state.viewMonth = 11; state.viewYear--; }
      renderCalendar();
    }

    if (calPrev) calPrev.addEventListener('click', function () { shiftMonth(-1); });
    if (calNext) calNext.addEventListener('click', function () { shiftMonth(1); });

    /* ---------- 3. lépés: idősávok ---------- */
    const slotGrid = root.querySelector('#slot-grid');
    const slotDateLabel = root.querySelector('#slot-date-label');

    function renderSlots() {
      if (!slotGrid) return;
      if (slotDateLabel) {
        slotDateLabel.textContent = state.date ? formatDateHu(state.date) : '';
      }
      slotGrid.innerHTML = TIME_SLOTS.map(function (t) {
        const sel = state.slot === t ? ' selected' : '';
        return '<button type="button" class="slot-btn' + sel + '" data-slot="' + t + '">' + t + '</button>';
      }).join('');

      slotGrid.querySelectorAll('.slot-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          slotGrid.querySelectorAll('.slot-btn').forEach(function (b) { b.classList.remove('selected'); });
          btn.classList.add('selected');
          state.slot = btn.getAttribute('data-slot');
          updateNextState();
        });
      });
    }

    /* ---------- 4. lépés: ügyféladatok ---------- */
    const fName = root.querySelector('#bk-name');
    const fPhone = root.querySelector('#bk-phone');
    const fLocation = root.querySelector('#bk-location');
    const fAddress = root.querySelector('#bk-address');

    function validateForm() {
      let valid = true;
      const fields = [
        { el: fName, min: 2 },
        { el: fPhone, min: 6 },
        { el: fLocation, min: 2 },
        { el: fAddress, min: 2 }
      ];
      fields.forEach(function (f) {
        if (!f.el) return;
        const wrap = f.el.closest('.field');
        const val = f.el.value.trim();
        let bad = val.length < f.min;
        if (f.el === fPhone) {
          bad = !/^[\d+\s()-]{6,}$/.test(val);
        }
        if (wrap) wrap.classList.toggle('invalid', bad);
        if (bad) valid = false;
      });
      return valid;
    }

    [fName, fPhone, fLocation, fAddress].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', function () {
        const wrap = el.closest('.field');
        if (wrap && wrap.classList.contains('invalid')) {
          wrap.classList.remove('invalid');
        }
      });
    });

    /* ---------- Modal ---------- */
    const overlay = document.getElementById('booking-modal');
    const modalSummary = document.getElementById('modal-summary');
    const modalClose = root.ownerDocument.querySelectorAll('[data-modal-close]');

    function openModal() {
      if (!overlay) return;
      state.name = fName ? fName.value.trim() : '';
      state.phone = fPhone ? fPhone.value.trim() : '';
      state.location = fLocation ? fLocation.value.trim() : '';
      state.address = fAddress ? fAddress.value.trim() : '';

      if (modalSummary) {
        modalSummary.innerHTML = '' +
          row('Projekt típusa', PROJECT_TYPES[state.projectType] || '—') +
          row('Időpont', state.date ? formatDateHu(state.date) : '—') +
          row('Idősáv', state.slot || '—') +
          row('Név', state.name) +
          row('Telefon', state.phone) +
          row('Település / Helyszín', state.location) +
          row('Helyrajzi szám / Cím', state.address);
      }
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function row(k, v) {
      return '<div class="srow"><span class="k">' + k + '</span><span class="v">' +
        escapeHtml(v) + '</span></div>';
    }

    function escapeHtml(str) {
      if (str == null) return '';
      return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function closeModal() {
      if (!overlay) return;
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }

    modalClose.forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });
    if (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
      });
    }

    /* Új foglalás indítása a modalból */
    const restartBtn = document.querySelector('[data-modal-restart]');
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        closeModal();
        state.projectType = null;
        state.date = null;
        state.slot = null;
        if (fName) fName.value = '';
        if (fPhone) fPhone.value = '';
        if (fLocation) fLocation.value = '';
        if (fAddress) fAddress.value = '';
        root.querySelectorAll('.choice-card.selected').forEach(function (c) {
          c.classList.remove('selected');
        });
        renderCalendar();
        renderSlots();
        goToStep(1);
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    /* ---------- Navigációs gombok ---------- */
    if (btnNext) {
      btnNext.addEventListener('click', function () {
        if (state.step < 4) {
          if (state.step === 2 && state.date) renderSlots();
          goToStep(state.step + 1);
        } else {
          if (validateForm()) {
            openModal();
          }
        }
      });
    }
    if (btnPrev) {
      btnPrev.addEventListener('click', function () {
        if (state.step > 1) goToStep(state.step - 1);
      });
    }

    /* ---------- Indulás ---------- */
    renderCalendar();
    renderSlots();
    goToStep(1);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
