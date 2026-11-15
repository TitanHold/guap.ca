/**
 * GUAP.CA — Interactive Scripts & CLI Tool
 * Developed by Andrew Paolucci (@adpaolucci)
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initCliGenerator();
  initLightbox();
  initCopyButtons();
});

/* -----------------------------------------------------------------------------
 * 1. Navbar Scroll & Mobile Navigation
 * -------------------------------------------------------------------------- */
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  const toggleBtn = document.querySelector('.mobile-menu-toggle');
  const drawer = document.querySelector('.mobile-nav-drawer');
  const navItems = document.querySelectorAll('.nav-item');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    updateActiveNavItem();
  });

  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      drawer.classList.toggle('open');
      const isOpen = drawer.classList.contains('open');
      toggleBtn.innerHTML = isOpen ? '&#10005;' : '&#9776;';
    });

    document.querySelectorAll('.mobile-nav-item').forEach(item => {
      item.addEventListener('click', () => {
        drawer.classList.remove('open');
        toggleBtn.innerHTML = '&#9776;';
      });
    });
  }

  function updateActiveNavItem() {
    const sections = document.querySelectorAll('section[id]');
    const scrollPos = window.scrollY + 120;

    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');

      if (scrollPos >= top && scrollPos < top + height) {
        navItems.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  }
}

/* -----------------------------------------------------------------------------
 * 2. Interactive CLI Command Generator
 * -------------------------------------------------------------------------- */
function initCliGenerator() {
  const engineSelect = document.getElementById('cli-engine');
  const sourceSelect = document.getElementById('cli-source');
  const targetSelect = document.getElementById('cli-target');
  const splitSelect = document.getElementById('cli-split');
  const dryRunCheck = document.getElementById('cli-dryrun');
  const dedupCheck = document.getElementById('cli-dedup');
  const threadCheck = document.getElementById('cli-thread');
  const encryptCheck = document.getElementById('cli-encrypt');
  const batesCheck = document.getElementById('cli-bates');
  const outputElem = document.getElementById('generated-command');
  const copyBtn = document.getElementById('copy-cli-btn');

  if (!outputElem) return;

  function updateCommand() {
    const engine = engineSelect ? engineSelect.value : 'rust';
    const source = sourceSelect ? sourceSelect.value : 'takeout';
    const target = targetSelect ? targetSelect.value : 'pst';
    const split = splitSelect ? splitSelect.value : 'none';
    const isDryRun = dryRunCheck ? dryRunCheck.checked : false;
    const isDedup = dedupCheck ? dedupCheck.checked : false;
    const isThread = threadCheck ? threadCheck.checked : false;
    const isEncrypt = encryptCheck ? encryptCheck.checked : false;
    const isBates = batesCheck ? batesCheck.checked : false;

    let srcPath = '';
    let dstPath = '';

    // Sample paths based on source
    switch (source) {
      case 'takeout':
        srcPath = 'D:\\Archive\\GoogleTakeout.zip';
        break;
      case 'thunderbird':
        srcPath = 'C:\\Users\\User\\AppData\\Roaming\\Thunderbird\\Profiles\\...\\ImapMail';
        break;
      case 'apple':
        srcPath = '/Users/user/Library/Mail/V10/...';
        break;
      case 'olm':
        srcPath = 'D:\\Archive\\OutlookMac.olm';
        break;
      case 'maildir':
        srcPath = '/var/mail/vhosts/domain.com/user';
        break;
      case 'mbox':
        srcPath = 'D:\\Archive\\AllMail.mbox';
        break;
      case 'imap':
        srcPath = 'imap://imap.gmail.com:993';
        break;
      case 'pst':
        srcPath = 'D:\\Archive\\Legacy2010.pst';
        break;
      default:
        srcPath = 'D:\\Archive\\MailSource';
    }

    // Target destinations
    switch (target) {
      case 'pst':
        dstPath = 'D:\\Migration\\Output.pst';
        break;
      case 'eml':
        dstPath = 'D:\\Migration\\EML_Tree';
        break;
      case 'mbox':
        dstPath = 'D:\\Migration\\Archive.mbox.gz';
        break;
    }

    let cmd = '';

    if (engine === 'rust') {
      if (source === 'imap') {
        cmd = `mail2rust imap --host "imap.gmail.com" --port 993 --username "user@gmail.com" --output "${dstPath}"`;
        if (target === 'eml') cmd = `mail2rust imap --host "imap.gmail.com" --output-dir "${dstPath}"`;
      } else {
        const subcmd = target === 'pst' ? 'pst' : (target === 'eml' ? 'eml' : 'mbox');
        cmd = `mail2rust ${subcmd} "${srcPath}" "${dstPath}"`;
      }

      if (isDryRun) cmd += ' --dry-run';
      if (isDedup) cmd += ' --dedup auto';

      if (split === 'year') {
        cmd += ' --split-by year';
      } else if (split === '15gb') {
        cmd += ' --max-pst-gb 15';
      } else if (split === 'threads' || isThread) {
        cmd += ' --cluster-threads --max-pst-gb 20';
      }

      if (isEncrypt && target === 'pst') {
        cmd += ' --encryption cyclic --password "SecureVault2026!"';
      }

      if (isBates) {
        cmd += ' --bates-prefix "CASE-2026" --bates-start 1000';
      }
    } else {
      // Python engine: mail2mail
      const subcmd = target === 'pst' ? 'pst' : (target === 'eml' ? 'eml' : 'mbox');
      cmd = `python mail2mail.py ${subcmd} "${srcPath}" "${dstPath}"`;

      if (isDryRun) cmd += ' --dry-run';
      if (isDedup) cmd += ' --dedup auto';

      if (split === 'year') {
        cmd += ' --split-by year';
      } else if (split === '15gb') {
        cmd += ' --max-pst-gb 15';
      }

      cmd += ' --audit-log "D:\\Migration\\audit_manifest.csv" --resume';
    }

    outputElem.textContent = cmd;
  }

  const inputs = [engineSelect, sourceSelect, targetSelect, splitSelect, dryRunCheck, dedupCheck, threadCheck, encryptCheck, batesCheck];
  inputs.forEach(el => {
    if (el) el.addEventListener('change', updateCommand);
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(outputElem.textContent).then(() => {
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        copyBtn.style.background = '#10b981';
        setTimeout(() => {
          copyBtn.textContent = originalText;
          copyBtn.style.background = '';
        }, 2000);
      });
    });
  }

  updateCommand();
}

/* -----------------------------------------------------------------------------
 * 3. Screenshot Lightbox
 * -------------------------------------------------------------------------- */
function initLightbox() {
  const modal = document.getElementById('lightbox-modal');
  const imgElem = document.getElementById('lightbox-img');
  const captionElem = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close');
  const cards = document.querySelectorAll('.gallery-card');

  if (!modal || !imgElem) return;

  cards.forEach(card => {
    card.addEventListener('click', () => {
      const img = card.querySelector('img');
      const title = card.querySelector('h4') ? card.querySelector('h4').textContent : '';
      const desc = card.querySelector('p') ? card.querySelector('p').textContent : '';

      if (img) {
        imgElem.src = img.src;
        imgElem.alt = title;
        if (captionElem) {
          captionElem.innerHTML = `<strong>${title}</strong> &mdash; ${desc}`;
        }
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.classList.contains('lightbox-container')) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeModal();
    }
  });
}

/* -----------------------------------------------------------------------------
 * 4. General Code Block Copy Buttons
 * -------------------------------------------------------------------------- */
function initCopyButtons() {
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const wrapper = btn.closest('.code-block-wrapper');
      if (!wrapper) return;
      const code = wrapper.querySelector('pre code') || wrapper.querySelector('pre');
      if (!code) return;

      navigator.clipboard.writeText(code.innerText.trim()).then(() => {
        const originalText = btn.textContent;
        btn.textContent = 'Copied!';
        btn.style.color = '#10b981';
        setTimeout(() => {
          btn.textContent = originalText;
          btn.style.color = '';
        }, 1800);
      });
    });
  });
}
