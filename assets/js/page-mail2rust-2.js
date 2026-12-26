/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    document.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pre = btn.closest('.code-block').querySelector('pre');
        const original = btn.textContent;
        const showFailed = () => {
          btn.textContent = 'Copy failed';
          setTimeout(() => { btn.textContent = original; }, 1800);
        };
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
          showFailed();
          return;
        }
        navigator.clipboard.writeText(pre.innerText.trim()).then(() => {
          btn.textContent = 'Copied!';
          btn.classList.add('guap-copied-orange');
          setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('guap-copied-orange');
          }, 1800);
        }).catch(showFailed);
      });
    });

    if (window.location.protocol === 'file:') {
      document.querySelectorAll('a[data-local-href]').forEach(a => {
        a.setAttribute('href', a.getAttribute('data-local-href'));
      });
      document.querySelectorAll('img[data-local-src]').forEach(img => {
        img.setAttribute('src', img.getAttribute('data-local-src'));
      });
      document.querySelectorAll('[data-local-img]').forEach(el => {
        el.setAttribute('data-img', el.getAttribute('data-local-img'));
      });
    }
  
