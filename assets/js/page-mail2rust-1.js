/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    // Lightbox modal logic
    const modal = document.getElementById('lightbox');
    const modalImg = document.getElementById('lightbox-image');
    const modalCaption = document.getElementById('lightbox-caption');
    const closeBtn = document.getElementById('lightbox-close');

    document.querySelectorAll('.screenshot-card').forEach(card => {
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      const openCard = () => {
        const src = card.getAttribute('data-img');
        const title = card.getAttribute('data-title') || '';
        const desc = card.getAttribute('data-desc') || '';
        if (!src) return;
        modalImg.src = src;
        modalImg.alt = title;
        modalCaption.textContent = '';
        const strong = document.createElement('strong');
        strong.textContent = title;
        modalCaption.appendChild(strong);
        if (desc) {
          modalCaption.appendChild(document.createTextNode(' \u2014 ' + desc));
        }
        modal.classList.add('active');
        document.body.classList.add('guap-modal-open');
      };
      card.addEventListener('click', openCard);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCard();
        }
      });
    });

    function closeModal() {
      modal.classList.remove('active');
      modalImg.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      document.body.classList.remove('guap-modal-open');
    }

    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
    });
  
