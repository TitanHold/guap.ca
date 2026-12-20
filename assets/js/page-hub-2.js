/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    // Offline navigation mapper: rewrite canonical URLs to local files when opened locally
    if (window.location.protocol === 'file:') {
      document.querySelectorAll('a[data-local-href]').forEach(a => {
        a.setAttribute('href', a.getAttribute('data-local-href'));
      });
      document.querySelectorAll('img[data-local-src]').forEach(img => {
        img.setAttribute('src', img.getAttribute('data-local-src'));
      });
    }
  
