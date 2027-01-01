(function () {
  'use strict';

  var dlg = document.getElementById('mnMenu');
  var triggerBtn = document.getElementById('menuOpenBtn') || document.getElementById('menuToggleBtn') || document.getElementById('drawerOpenBtn');

  /* 1. Single-open accordion coordination inside dialog#mnMenu so expanded groups stay compact */
  if (dlg) {
    var groups = Array.prototype.slice.call(dlg.querySelectorAll('.mn-menu-groups details'));
    groups.forEach(function (det) {
      det.addEventListener('toggle', function () {
        if (!det.open) return;
        groups.forEach(function (other) {
          if (other !== det && other.open) other.open = false;
        });
      });
    });

    /* Close menu on backdrop click outside inner frame */
    dlg.addEventListener('click', function (ev) {
      if (ev.target === dlg && dlg.open) {
        dlg.close();
      }
    });

    /* Restore focus cleanly to trigger button when dialog closes */
    dlg.addEventListener('close', function () {
      document.documentElement.style.setProperty('--evx-kb-offset', '0px');
      if (triggerBtn && typeof triggerBtn.focus === 'function') {
        triggerBtn.setAttribute('aria-expanded', 'false');
        try {
          triggerBtn.focus({ preventScroll: true });
        } catch (e) {
          triggerBtn.focus();
        }
      }
    });
  }

  /* 2. visualViewport virtual keyboard protection (V3.1 K17 Layer 3) */
  if (window.visualViewport) {
    var updateKeyboardOffset = function () {
      var vv = window.visualViewport;
      var kbHeight = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      var effective = kbHeight > 90 ? kbHeight : 0;
      document.documentElement.style.setProperty('--evx-kb-offset', effective + 'px');

      if (effective > 0) {
        var active = document.activeElement;
        if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) {
          window.requestAnimationFrame(function () {
            try {
              active.scrollIntoView({ block: 'center', behavior: 'smooth' });
            } catch (e) {
              active.scrollIntoView(false);
            }
          });
        }
      }
    };

    window.visualViewport.addEventListener('resize', updateKeyboardOffset, { passive: true });
    window.visualViewport.addEventListener('scroll', updateKeyboardOffset, { passive: true });
  }
})();
