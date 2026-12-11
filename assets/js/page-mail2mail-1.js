/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    document.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pre = btn.closest('.code-block').querySelector('pre');
        navigator.clipboard.writeText(pre.innerText.trim()).then(() => {
          const original = btn.textContent;
          btn.textContent = 'Copied!';
          btn.classList.add('guap-copied-sky');
          setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('guap-copied-sky');
          }, 1800);
        });
      });
    });
  
