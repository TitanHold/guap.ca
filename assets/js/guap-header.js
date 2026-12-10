/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    (function initUnifiedGuapHeader() {
      const btn = document.querySelector('.guap-menu-toggle');
      const drawer = document.getElementById('guapMobileDrawer');
      if (!btn || !drawer) return;
      function setOpen(open) {
        drawer.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      btn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
      drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    })();
  
