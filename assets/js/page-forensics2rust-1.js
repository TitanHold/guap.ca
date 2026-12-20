/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    // Accessible tabs + hidden="until-found" beforematch synchronization
    (function initWorkbenchTabs() {
      const tablist = document.querySelector('.workbench-nav[role="tablist"]');
      const container = document.querySelector('.workbench-container');
      if (!tablist || !container) return;
      const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
      const panels = Array.from(container.querySelectorAll('[role="tabpanel"]'));

      function selectTab(tab, moveFocus) {
        tabs.forEach(t => {
          const active = t === tab;
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        const targetId = tab.getAttribute('data-target');
        panels.forEach(p => {
          if (p.id === targetId) {
            p.removeAttribute('hidden');
            p.setAttribute('tabindex', '0');
          } else {
            p.hidden = 'until-found';
            p.removeAttribute('tabindex');
          }
        });
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
        if (moveFocus) tab.focus();
      }

      tabs.forEach((tab, idx) => {
        tab.addEventListener('click', () => selectTab(tab, false));
        tab.addEventListener('keydown', (e) => {
          let next = null;
          if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
          else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
          else if (e.key === 'Home') next = tabs[0];
          else if (e.key === 'End') next = tabs[tabs.length - 1];
          if (next) {
            e.preventDefault();
            selectTab(next, true);
          }
        });
      });

      container.addEventListener('beforematch', (e) => {
        const matched = e.target.closest('[role="tabpanel"]');
        if (!matched) return;
        const owner = tabs.find(t => t.getAttribute('data-target') === matched.id);
        if (owner) selectTab(owner, false);
      });

      if (!('onbeforematch' in HTMLElement.prototype)) {
        panels.forEach(p => { p.removeAttribute('hidden'); });
      }
    })();

    // Invoker-command copy button with legacy fallback & VoiceOver deduplication
    (function initCopyButtons() {
      const timers = new WeakMap();
      let lastMessage = '';

      function legacyCopy(text) {
        const prev = document.activeElement;
        const field = Object.assign(document.createElement('textarea'), { value: text });
        field.setAttribute('readonly', '');
        field.className = 'guap-clip-tmp';
        document.body.append(field);
        field.select();
        try { return document.execCommand('copy'); }
        finally {
          field.remove();
          if (prev && prev.focus) prev.focus({ preventScroll: true });
        }
      }

      function report(button, ok) {
        const tip = button.nextElementSibling;
        clearTimeout(timers.get(button));
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        let message = ok ? 'Copied' : 'Copy failed';
        if (message === lastMessage) message += '\u00A0';
        lastMessage = message;
        if (tip) tip.textContent = '';
        void button.offsetWidth;
        button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
        if (tip) requestAnimationFrame(() => { tip.textContent = message; });
        timers.set(button, setTimeout(() => {
          button.removeAttribute('data-copied');
          button.removeAttribute('data-failed');
          if (tip) tip.textContent = '';
        }, 2000));
      }

      async function copyTarget(button, target) {
        if (!target) return;
        const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          report(button, true);
        } catch {
          report(button, legacyCopy(text));
        }
      }

      if ('CommandEvent' in window) {
        document.addEventListener('command', (e) => {
          if (e.command && e.command.startsWith('--copy')) {
            copyTarget(e.source, e.target);
          }
        }, true);
      } else {
        document.addEventListener('click', (e) => {
          if (e.defaultPrevented) return;
          const btn = e.target.closest('button[command^="--copy"]');
          if (!btn) return;
          const target = document.getElementById(btn.getAttribute('commandfor'));
          if (target) copyTarget(btn, target);
        });
      }
    })();

    function updateSuiteCommand() {
      const domain = document.getElementById('cli-domain').value;
      const mode = document.getElementById('cli-mode').value;
      const filter = document.getElementById('cli-filter').value;
      const format = document.getElementById('cli-format').value;
      let cmd = '';

        if (domain === 'mcp') {
          cmd = 'forensics2rust mcp';
        } else if (domain === 'diff') {
          cmd = 'forensics2rust diff --left .\\baseline\\NTUSER.DAT --right .\\incident\\NTUSER.DAT --tool hive.offline --keys key_path,value_name';
        } else if (domain === 'export') {
          const fmt = format === 'csv-custody' ? 'csv' : (format === 'html' ? 'html' : 'json');
          cmd = 'forensics2rust --source .\\evidence --format ' + fmt + ' --out .\\dfir_bundle export --category posture';
        } else {
          let srcFlag = mode === 'dir' ? ' --source .\\evidence' : (mode === 'hive' ? ' --offline .\\evidence\\NTUSER.DAT' : (mode === 'srum' ? ' --offline .\\evidence\\SRUDB.dat' : ''));
          let qFlag = filter === 'eid' ? ' --filter "event_id == 4688" --sort "timestamp:desc" --limit 50' : (filter === 'run' ? ' --filter "key_path contains \'Run\'" --limit 50' : (filter === 'limit' ? ' --limit 100' : ' --limit 50'));
          let outFlag = format === 'json' ? ' --format json' : (format === 'csv-custody' ? ' --format csv --out .\\out\\report.csv --custody .\\out\\custody.json' : (format === 'html' ? ' --format html --out .\\out\\report.html' : ' --format table'));
          cmd = 'forensics2rust' + srcFlag + qFlag + outFlag + ' ' + domain;
        }
      const out = document.getElementById('suite-cmd-output');
      if (out) out.innerText = cmd;
    }
    document.querySelectorAll('.cmd-select').forEach(el => el.addEventListener('change', updateSuiteCommand));
    updateSuiteCommand();

    if (window.location.protocol === 'file:') {
      document.querySelectorAll('a[data-local-href]').forEach(a => {
        a.setAttribute('href', a.getAttribute('data-local-href'));
      });
      document.querySelectorAll('img[data-local-src]').forEach(img => {
        img.setAttribute('src', img.getAttribute('data-local-src'));
      });
    }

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
  
