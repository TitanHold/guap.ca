/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    // Tabbed Workbench Console Controller
    document.querySelectorAll('.workbench-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.workbench-tab').forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.workbench-pane').forEach(p => p.classList.remove('active'));
        
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        const targetId = tab.getAttribute('data-target');
        const targetPane = document.getElementById(targetId);
        if (targetPane) targetPane.classList.add('active');
      });
    });

    // CLI Command Generator Logic
    function updateCommand() {
      const task = document.getElementById('cmd-subcommand').value;
      const format = document.getElementById('cmd-format').value;
      const flags = document.getElementById('cmd-flags').value;

      let cmd = '';
      if (task === 'cache') {
        if (flags === 'website-dirs') {
          cmd = 'chrome2rust cache extract "%LOCALAPPDATA%/Google/Chrome/User Data/Default/Cache/Cache_Data" --output-dir ./extracted_cache --website-dirs --use-detected-ext';
        } else {
          const cacheFlag = flags === 'decrypt'
            ? '--no-zero-length'
            : (flags === 'custody' ? '--audit-manifest ./audit_manifest.csv' : '--hashes');
          cmd = 'chrome2rust cache list "%LOCALAPPDATA%/Google/Chrome/User Data/Default/Cache/Cache_Data" ' + cacheFlag + ' --format ' + format;
        }
      } else if (task === 'analyze') {
        const anaFlag = flags === 'decrypt'
          ? '--decrypt --hashes'
          : (flags === 'custody' ? '--audit-manifest ./audit_manifest.csv --hashes' : '--hashes');
        cmd = 'chrome2rust analyze "%LOCALAPPDATA%/Google/Chrome/User Data/Default" ' + anaFlag + (format === 'json' ? ' --json' : '');
      } else if (task === 'report') {
        const rptFmt = format === 'json' ? 'json' : (format === 'csv' || format === 'table' ? 'all' : 'html');
        const rptOut = rptFmt === 'json' ? './forensic_report.json' : (rptFmt === 'all' ? './forensic_bundle' : './forensic_report.html');
        const rptFlag = flags === 'decrypt'
          ? ' --decrypt'
          : (flags === 'custody' ? ' --audit-manifest ./audit_manifest.csv' : '');
        cmd = 'chrome2rust report "%LOCALAPPDATA%/Google/Chrome/User Data/Default" --format ' + rptFmt + ' --output ' + rptOut + rptFlag;
      } else if (task === 'fx') {
        cmd = 'chrome2rust fx history "./places.sqlite" --format ' + format;
      } else if (task === 'unified') {
        cmd = 'chrome2rust unified history "./places.sqlite" --format csv --output ./unified.csv --custody-manifest ./custody.json';
      } else if (task === 'carve') {
        cmd = 'chrome2rust carve images "./Cache_Data" --format ' + format;
      } else if (task === 'custody') {
        cmd = 'chrome2rust custody "%LOCALAPPDATA%/Google/Chrome/User Data/Default" --output-manifest ./audit_manifest.csv' + (format === 'json' ? ' --json' : '');
      } else if (task === 'mcp') {
        cmd = 'chrome2rust mcp';
      } else if (task === 'gui') {
        cmd = 'chrome2rust gui "%LOCALAPPDATA%/Google/Chrome/User Data/Default"' + (flags === 'decrypt' ? ' --decrypt' : '');
      }

      document.getElementById('cmd-output').innerText = cmd;
    }

    ['cmd-subcommand', 'cmd-format', 'cmd-flags'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', updateCommand);
    });

    document.querySelectorAll('.copy-btn[data-copy-target]').forEach(btn => {
      btn.addEventListener('click', () => {
        const el = document.getElementById(btn.getAttribute('data-copy-target'));
        if (!el) return;
        const orig = btn.innerText;
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
          btn.innerText = 'Copy failed';
          setTimeout(() => { btn.innerText = orig; }, 2000);
          return;
        }
        navigator.clipboard.writeText(el.innerText.trim()).then(() => {
          btn.innerText = 'Copied!';
          setTimeout(() => { btn.innerText = orig; }, 2000);
        }).catch(() => {
          btn.innerText = 'Copy failed';
          setTimeout(() => { btn.innerText = orig; }, 2000);
        });
      });
    });

    // Local file preview navigation helper
    if (window.location.protocol === 'file:') {
      document.querySelectorAll('a[data-local-href]').forEach(a => {
        a.setAttribute('href', a.getAttribute('data-local-href'));
      });
      document.querySelectorAll('img[data-local-src]').forEach(img => {
        img.setAttribute('src', img.getAttribute('data-local-src'));
      });
    }
  
