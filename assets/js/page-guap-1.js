/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    (function initGuapPortal() {
      const opEl = document.getElementById('guap-op');
      const rbEl = document.getElementById('guap-rb');
      const outEl = document.getElementById('guap-cmd-out');
      const copyBtn = document.getElementById('copyCmdBtn');

      function update() {
        const op = opEl.value;
        const rb = rbEl.value;
        if (op === 'status') outEl.textContent = 'guap status';
        else if (op === 'runbook') outEl.textContent = `guap runbook run ${rb} --format md`;
        else if (op === 'ask') outEl.textContent = `guap ask "Run ${rb} and summarize actionable findings."`;
        else if (op === 'stage') outEl.textContent = 'guap stage sys2rust/hw_service_control --rationale "Disable unused Fax service" --rollback "Restore Fax to Manual" --args \'{"service_name":"Fax","action":"set_startup","startup_type":"Disabled"}\'';
        else if (op === 'rollback') outEl.textContent = 'guap approvals rollback <card_id> --dry-run';
        else if (op === 'bundle') outEl.textContent = 'guap bundle create --out D:\\guap-portable && guap bundle verify --dir D:\\guap-portable';
        else if (op === 'mcp') outEl.textContent = 'guap mcp';
      }
      opEl.addEventListener('change', update);
      rbEl.addEventListener('change', update);
      update();

      let timer = null;
      async function copyText() {
        const txt = (outEl.textContent || '').trim();
        if (!txt) return;
        try { await navigator.clipboard.writeText(txt); } catch { return; }
        const tip = copyBtn.nextElementSibling;
        clearTimeout(timer);
        copyBtn.setAttribute('data-copied', '');
        if (tip) tip.textContent = 'Copied';
        timer = setTimeout(() => {
          copyBtn.removeAttribute('data-copied');
          if (tip) tip.textContent = '';
        }, 2000);
      }
      if ('CommandEvent' in window) {
        document.addEventListener('command', (e) => { if (e.source === copyBtn) copyText(); }, true);
      } else {
        copyBtn.addEventListener('click', copyText);
      }

      if (window.location.protocol === 'file:') {
        document.querySelectorAll('a[data-local-href]').forEach(a => a.setAttribute('href', a.getAttribute('data-local-href')));
        document.querySelectorAll('img[data-local-src]').forEach(img => img.setAttribute('src', img.getAttribute('data-local-src')));
      }
    })();
  
