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
          btn.classList.add('guap-copied-sky');
          setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('guap-copied-sky');
          }, 1800);
        }).catch(showFailed);
      });
    });
  
